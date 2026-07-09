/**
 * name : repositories.js
 * author : Prajwal
 * created-date : 11-Jun-2026
 * Description : Repository related information.
 */

// Dependencies
const repositoriesHelper = require(MODULES_BASE_PATH + "/repositories/helper");

module.exports = class Repositories {
  static get name() {
    return "repositories";
  }

  /**
   * @api {get} /repository-service/v1/repositories/contents/:_id
   * Fetch paginated list of resources belonging to a repository.
   * @apiVersion 1.0.0
   * @apiName contents
   * @apiGroup Repositories
   * @apiParam {String} _id Repository UUID
   * @apiQuery {Number} [page=1] Page number
   * @apiQuery {Number} [limit=100] Page size
   * @apiQuery {String} [processing_status] Filter by processing status
   * @apiQuery {String} [review_status] Filter by review status
   * @apiQuery {Boolean} [is_resource_processed] Filter by processed flag
   * @apiHeader {String} internal-access-token Internal service token
   * @apiSampleRequest /repository-service/v1/repositories/contents/uuid-here
   * @apiUse successBody
   * @apiUse errorBody
   * @apiParamExample {json} Response:
   *   {
   *     "message": "Resource list fetched successfully",
   *     "status": 200,
   *     "result": [],
   *     "count": 0
   *   }
   */

  /**
   * Fetch paginated list of resources for a repository.
   * @method
   * @name contents
   * @param {Object} req - Request object.
   * @param {String} req.params._id - Repository UUID.
   * @param {Number} req.pageNo - Current page number (set by pagination middleware).
   * @param {Number} req.pageSize - Page size (set by pagination middleware).
   * @param {String} [req.query.processing_status] - Filter by resource processing status.
   * @param {String} [req.query.review_status] - Filter by resource review status.
   * @param {String} [req.query.is_resource_processed] - Filter by processed flag ('true'/'false').
   * @returns {Promise<Object>} Paginated resource list with total count.
   */
  async contents(req) {
    return new Promise(async (resolve, reject) => {
      try {
        const repositoryId = req.params._id;
        const { pageNo, pageSize } = req;

        const filters = {
          processing_status: req.query.processing_status || null,
          review_status: req.query.review_status || null,
          is_resource_processed:
            req.query.is_resource_processed !== undefined
              ? req.query.is_resource_processed === "true"
              : null,
        };

        const result = await repositoriesHelper.contents(
          repositoryId,
          filters,
          pageNo,
          pageSize,
        );
        return resolve(result);
      } catch (error) {
        return reject({
          status: error.status || HTTP_STATUS_CODE.internal_server_error.status,
          message:
            error.message || HTTP_STATUS_CODE.internal_server_error.message,
          errorObject: error,
        });
      }
    });
  }
  /**
   * @api {post} /repository-service/v1/repositories/create
   * Create a new repository from a Google Drive link.
   */
  async create(req) {
    try {
      // Notice we use the lowercase 'repositoriesHelper' based on your import!
      const repository = await repositoriesHelper.createRepository(req.body);

      return {
        status: 201, // HTTP_STATUS_CODE.created.status
        message: "Repository created successfully",
        data: repository,
      };
    } catch (error) {
      console.error("Error creating repository:", error);
      throw {
        status: error.status || 500, // HTTP_STATUS_CODE.internal_server_error.status
        message: error.message || "Internal server error",
      };
    }
  }

  /**
   * @api {delete} /repository-service/v1/repositories/delete/:_id
   * Delete a repository.
   */
  async delete(req) {
    try {
      // Your router maps the ID to req.params._id
      const repoId = req.params._id;

      await repositoriesHelper.deleteRepository(repoId);

      return {
        status: 200, // HTTP_STATUS_CODE.ok.status
        message: "Repository deleted successfully",
      };
    } catch (error) {
      console.error("Error deleting repository:", error);
      throw {
        status: error.status || 500, // HTTP_STATUS_CODE.internal_server_error.status
        message: error.message || "Internal server error",
      };
    }
  }
  /**
   * List repositories
   * @method
   * @name list
   * @param {Object} req - HTTP request object
   * @returns {Promise<Object>}
   */
  async list(req) {
    try {
      // Your pagination middleware attaches these directly to 'req'
      const pageNo = req.pageNo || 1;
      const pageSize = req.pageSize || 100;

      // Extract user_id from query parameters (if provided)
      const userId = req.query.user_id || null;

      // Call the helper
      const result = await repositoriesHelper.list(userId, pageNo, pageSize);

      // Return the raw object directly back to your routeHandler!
      return result;
    } catch (error) {
      return {
        status: error.status || 500,
        message: error.message || "Failed to fetch repositories",
        errorObject: error,
      };
    }
  }
};
