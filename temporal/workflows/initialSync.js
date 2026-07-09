'use strict';

const { proxyActivities } = require('@temporalio/workflow');

// Setup activities with a standard retry policy
const { performInitialDriveSync } = proxyActivities({
    startToCloseTimeout: '1 hour', // Syncing thousands of files can take time!
    retry: {
        initialInterval: '15 seconds',
        backoffCoefficient: 2,
        maximumAttempts: 3, // Try up to 3 times if Google API flakes out
    },
});

/**
 * Workflow to handle the initial syncing of a Google Drive folder.
 */
async function initialSyncWorkflow(repositoryId, folderUrl) {
    // Call the heavy-lifting activity
    await performInitialDriveSync(repositoryId, folderUrl);
    return 'Initial sync completed successfully';
}

module.exports = {
    initialSyncWorkflow,
};