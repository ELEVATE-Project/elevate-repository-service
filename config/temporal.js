const { Connection, Client } = require('@temporalio/client');

let temporalClient = null;

async function connectTemporal() {
    if (temporalClient) return temporalClient;

    try {
        // Connect to the Temporal server (defaults to localhost:7233 for local dev)
        const connection = await Connection.connect({
            address: process.env.TEMPORAL_ADDRESS || 'localhost:7233',
        });

        temporalClient = new Client({
            connection,
            namespace: process.env.TEMPORAL_NAMESPACE || 'default', // 'default' is standard for local
        });

        console.log('✅ Temporal Client connected successfully');
        return temporalClient;

    } catch (error) {
        console.error('❌ Failed to connect to Temporal:', error);
        throw error;
    }
}

function getClient() {
    if (!temporalClient) {
        throw new Error('Temporal client is not initialized. Call connectTemporal() first.');
    }
    return temporalClient;
}

module.exports = {
    connectTemporal,
    getClient
};