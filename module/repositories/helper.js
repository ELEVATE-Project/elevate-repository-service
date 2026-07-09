/**
 * name : helper.js
 * author : Prajwal
 * created-date : 11-Jun-2026
 * Description : Repositories helper methods.
 */

// Dependencies
const ResourcesQueries = require("@databaseQueries/resources");
const RepositoryTokensQueries = require("../../databaseQueries/repositoryTokens"); // ADDED THIS IMPORT!
const RepositoriesQueries = require('../../databaseQueries/repositories'); 
// Note: Double check if your folder file is named 'repositories.js' inside databaseQueries
const {
  GoogleDriveProvider,
} = require("../repository-tokens/providers/google-drive");
const RepositoriesQuery = require("../../databaseQueries/repositories");
const { v4: uuidv4 } = require("uuid");

module.exports = class RepositoriesHelper {
  /**
   * Fetch paginated list of resources for a repository.
   */
  static contents(repositoryId, filters = {}, pageNo = 1, pageSize = 100) {
    return new Promise(async (resolve, reject) => {
      try {
        const filter = { repository_id: repositoryId };

        if (filters.processing_status)
          filter.processing_status = filters.processing_status;
        if (filters.review_status) filter.review_status = filters.review_status;
        if (filters.is_resource_processed !== null)
          filter.is_resource_processed = filters.is_resource_processed;

        const { count, data } = await ResourcesQueries.findAll(
          filter,
          [],
          pageNo,
          pageSize,
        );

        return resolve({
          status: HTTP_STATUS_CODE.ok.status, // Assuming these are globally injected in your framework
          message: CONSTANTS.apiResponses.RESOURCE_LIST_FETCHED,
          data,
          count,
        });
      } catch (error) {
        return reject({
          status: HTTP_STATUS_CODE.internal_server_error.status,
          message:
            error.message || HTTP_STATUS_CODE.internal_server_error.message,
          errorObject: error,
        });
      }
    });
  }

  static async createRepository(body) {
    const { root_link, user_id } = body;

    if (!root_link) {
      throw { status: 400, message: "Folder root_link is required" };
    }
    if (!user_id) {
      throw { status: 400, message: "user_id is required" };
    }

    // 1. Find a repository owned by this user
    const existingRepo = await RepositoriesQueries.findOne({
      created_by: user_id,
      provider_type: "GOOGLE_DRIVE",
    });

    if (!existingRepo) {
      throw {
        status: 401,
        message: "User has no connected Google Drive repository",
      };
    }

    // 2. Fetch the token using the repository's ID
    const userToken = await RepositoryTokensQueries.findOne({
      repository_id: existingRepo.id,
    });

    if (!userToken) {
      throw {
        status: 401,
        message: "No active token found for this repository",
      };
    }

   // ⚡ Change it to this:
const oauthClient = GoogleDriveProvider.getOAuthClient(
  userToken.encrypted_access_token,
  userToken.encrypted_refresh_token,
);
    const driveData = await GoogleDriveProvider.validateFolderOnly(
      root_link,
      oauthClient,
    );

    // 3. Save to Database
    const repoData = {
      org_id: uuidv4(), // Dummy UUID since there is no org auth yet
      created_by: user_id,
      repository_name: driveData.folderName,
      provider_type: "GOOGLE_DRIVE",
      root_link: root_link,
      status: "SYNC_PENDING",
      sync_enabled: true,
      total_resources: 0,
    };

    const repository = await RepositoriesQuery.create(repoData);

    // 4. Trigger Temporal Workflow
    const { getClient } = require("@config/temporal");
    const temporalClient = getClient();

    await temporalClient.workflow.start("initialSyncWorkflow", {
      args: [repository.id, root_link, user_id],
      taskQueue: process.env.TEMPORAL_TASK_QUEUE || "elevate-repository-queue",
      workflowId: `sync-${repository.id}`,
    });

    return repository;
  }

  // ADDED THIS BACK SO YOUR DELETE API DOESN'T CRASH!
  static async deleteRepository(id) {
    if (!id) {
      throw { status: 400, message: "Repository ID is required" };
    }

    const existingRepo = await RepositoriesQuery.findOne({ id: id });
    if (!existingRepo) {
      throw { status: 404, message: "Repository not found" };
    }

    await RepositoriesQuery.deleteOne({ id: id });
    return true;
  }

 static async list(userId = null, pageNo = 1, pageSize = 100) {
    try {
      const filter = {};

      // Conditionally apply the user filter if passed in the URL
      if (userId) {
        filter.created_by = userId;
      }

      // Fetch from database
      const { count, data } = await RepositoriesQueries.findAll(
        filter,
        [],
        pageNo,
        pageSize,
        [["created_at", "DESC"]]
      );

      return {
        status: 200,
        message: userId 
          ? "User repository list fetched successfully" 
          : "All repositories fetched successfully",
        data: data,
        count: count
      };
    } catch (error) {
      throw error; // Let the controller catch it
    }
  }
};
