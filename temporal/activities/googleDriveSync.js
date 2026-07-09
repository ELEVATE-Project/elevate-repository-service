'use strict';

const { google } = require('googleapis');
const RepositoriesQueries = require('../../databaseQueries/repositories');
const ResourcesQueries = require('../../databaseQueries/resources');
const RepositorySyncsQueries = require('../../databaseQueries/repositorySyncs');
const RepositoryTokensQueries = require('../../databaseQueries/repositoryTokens'); // ✅ FIXED: Added missing import
const { GoogleDriveProvider } = require('../../module/repository-tokens/providers/google-drive'); // ✅ FIXED: Added missing provider import
const { v4: uuidv4 } = require('uuid');

function extractFolderId(url) {
    const match = url.match(/\/folders\/([a-zA-Z0-9_-]+)/);
    return match ? match[1] : null;
}

async function performInitialDriveSync(repositoryId, folderUrl, userId) {
    console.log(`Starting Initial Sync for Repository: ${repositoryId}`);


    // ⚡ MAKE SURE IT LOOKS LIKE THIS:
    const userToken = await RepositoryTokensQueries.findOne({ 
        provider_type: 'GOOGLE_DRIVE' 
    });

    if (!userToken) throw new Error("OAuth tokens not found in database.");
    // ✅ FIXED: Use correct schema field names (encrypted_access_token)
    const oauthClient = GoogleDriveProvider.getOAuthClient(
        userToken.encrypted_access_token, 
        userToken.encrypted_refresh_token
    );

    const syncRecord = await RepositorySyncsQueries.create({
        repository_id: repositoryId,
        sync_type: 'INITIAL',
        status: 'IN_PROGRESS',
        start_time: new Date()
    });

    try {
        const drive = google.drive({ version: 'v3', auth: oauthClient });
        const rootFolderId = extractFolderId(folderUrl);
        
        if (!rootFolderId) throw new Error("Invalid folder URL");

        let totalFilesScanned = 0;
        let filesAdded = 0;
        const allResources = [];
        const foldersToProcess = [rootFolderId];

        // Recursive Fetch Loop
        while (foldersToProcess.length > 0) {
            const currentFolderId = foldersToProcess.shift();
            let pageToken = null;

            do {
                const response = await drive.files.list({
                    q: `'${currentFolderId}' in parents and trashed=false`,
                    fields: 'nextPageToken, files(id, name, mimeType, size, webViewLink, createdTime, modifiedTime)',
                    pageSize: 1000,
                    pageToken: pageToken
                });

                const files = response.data.files || [];
                
                for (const file of files) {
                    totalFilesScanned++;
                    
                    if (file.mimeType === 'application/vnd.google-apps.folder') {
                        foldersToProcess.push(file.id);
                    } else {
                        allResources.push({
                            id: uuidv4(),
                            repository_id: repositoryId,
                            provider_file_id: file.id,
                            provider_parent_id: currentFolderId,
                            title: file.name,
                            file_name: file.name,
                            file_size: file.size || 0,
                            canonical_url: file.webViewLink,
                            provider_created_time: file.createdTime,
                            provider_modified_time: file.modifiedTime,
                            processing_status: 'DISCOVERED'
                        });
                        filesAdded++;
                    }
                }
                pageToken = response.data.nextPageToken;
            } while (pageToken);
        }

        // Bulk Insert into Database
        if (allResources.length > 0) {
            await ResourcesQueries.bulkCreate(allResources, ['title', 'file_name', 'file_size', 'canonical_url', 'provider_modified_time']);
            
            // Kafka notification engine
            if (process.env.KAFKA_COMMUNICATIONS_ON === 'ON') {
                try {
                    const kafka = require('../../config/kafka');
                    
                    const kafkaPayload = {
                        event: 'RESOURCES_DISCOVERED',
                        repository_id: repositoryId,
                        user_id: userId,
                        total_files_discovered: filesAdded,
                        timestamp: new Date().toISOString()
                    };

                    await kafka.publishMessage(process.env.KAFKA_TOPIC_SAMPLE, kafkaPayload);
                    console.log(`Kafka event published for Repository: ${repositoryId}`);
                } catch (kafkaError) {
                    console.error(`Failed to publish Kafka event for Repository: ${repositoryId}`, kafkaError);
                }
            }
        }

        // Update Repository & Sync Status to Complete
        await RepositoriesQueries.updateOne(
            { id: repositoryId },
            { status: 'ACTIVE', total_resources: filesAdded, last_successful_sync: new Date() }
        );

        await RepositorySyncsQueries.updateOne(
            { id: syncRecord.id },
            {
                status: 'COMPLETED',
                total_files_scanned: totalFilesScanned,
                files_added: filesAdded,
                end_time: new Date(),
                duration_ms: new Date().getTime() - syncRecord.start_time.getTime()
            }
        );

        console.log(`Successfully synced ${filesAdded} files for Repository: ${repositoryId}`);
        return true;

    } catch (error) {
        console.error(`Sync Failed for Repository: ${repositoryId}`, error);
        
        await RepositorySyncsQueries.updateOne(
            { id: syncRecord.id },
            {
                status: 'FAILED',
                error_message: String(error.message) || 'Unknown error',
                end_time: new Date()
            }
        );

        await RepositoriesQueries.updateOne(
            { id: repositoryId },
            { status: 'FAILED', last_failed_sync: new Date(), last_error_message: String(error.message) }
        );

        throw error; 
    }
}

module.exports = { performInitialDriveSync };