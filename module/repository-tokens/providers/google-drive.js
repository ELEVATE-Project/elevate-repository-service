/**
 * name : google-drive.js
 * author : Prajwal
 * created-date : 11-Jun-2026
 * Description : Google Drive OAuth2 access token refresh.
 */

const rp = require("request-promise");
const { google } = require("googleapis");

/**
 * Exchange a Google OAuth2 refresh token for a new access token.
 * @param {String} refreshToken - Decrypted refresh token.
 * @returns {Promise<{ access_token: String, expires_in: Number }>}
 */
async function refreshAccessToken(refreshToken) {
  const response = await rp({
    method: "POST",
    uri: process.env.GOOGLE_DRIVE_TOKEN_URL,
    form: {
      client_id: process.env.GOOGLE_DRIVE_CLIENT_ID,
      client_secret: process.env.GOOGLE_DRIVE_CLIENT_SECRET,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    },
    json: true,
  });

  if (!response.access_token) {
    const err = new Error(
      "Google Drive token refresh failed: no access_token in response",
    );
    err.status = 500;
    throw err;
  }

  return {
    access_token: response.access_token,
    expires_in: response.expires_in, // seconds, typically 3600
  };
}

function extractFolderId(url) {
  const match = url.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

class GoogleDriveProvider {
  static async validateAndFetchFolder(folderUrl) {
    // Ensure you add GOOGLE_API_KEY to your .env file
    const drive = google.drive({
      version: "v3",
      auth: process.env.GOOGLE_API_KEY,
    });

    const folderId = extractFolderId(folderUrl);
    if (!folderId) {
      throw { status: 400, message: "Invalid Google Drive folder URL format." };
    }

    let folderName = "";

    // 1. Check if the root folder is public and get its name
    try {
      const folderMeta = await drive.files.get({
        fileId: folderId,
        fields: "name, permissions",
      });

      folderName = folderMeta.data.name;

      const isPublic = folderMeta.data.permissions?.some(
        (p) => p.type === "anyone" || p.id === "anyoneWithLink",
      );
      console.log(isPublic,"line no 75");
      
      if (!isPublic) {
        throw {
          status: 403,
          message: "The provided Google Drive folder is not public.",
        };
      }
    } catch (error) {
      console.log(error,"line no 85");
      if (
        error.status === 403 ||
        error.status === 404 ||
        error.message === "The provided Google Drive folder is not public."
      ) {
        throw {
          status: 403,
          message: "The provided Google Drive folder is not public.",
        };
      }
      throw {
        status: 500,
        message: "Failed to communicate with Google Drive API.",
      };
    }

    // 2. Recursively fetch all files and nested folders
    const allFiles = [];
    const foldersToProcess = [folderId];

    while (foldersToProcess.length > 0) {
      const currentFolderId = foldersToProcess.shift();
      let pageToken = null;

      do {
        const response = await drive.files.list({
          q: `'${currentFolderId}' in parents and trashed=false`,
          fields: "nextPageToken, files(id, name, mimeType, size)",
          pageSize: 1000,
          pageToken: pageToken,
        });

        const files = response.data.files || [];

        for (const file of files) {
          if (file.mimeType === "application/vnd.google-apps.folder") {
            foldersToProcess.push(file.id); // Add nested folder to queue
          } else {
            allFiles.push(file); // Add file to list
          }
        }

        pageToken = response.data.nextPageToken;
      } while (pageToken);
    }

    return { folderId, folderName, files: allFiles };
  }

  /**
   * Generates an authenticated OAuth2 client for a specific user
   */
  static getOAuthClient(accessToken, refreshToken) {
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_DRIVE_CLIENT_ID,
      process.env.GOOGLE_DRIVE_CLIENT_SECRET
    );
    
    oauth2Client.setCredentials({
      access_token: accessToken,
      // refresh_token: refreshToken
    });
    
    return oauth2Client;
  }

  static async validateFolderOnly(folderUrl, authClient) {
    // Pass the user's specific auth client instead of the API key
    const drive = google.drive({
      version: "v3",
      auth: authClient,
    });

    const folderId = extractFolderId(folderUrl);
    if (!folderId) {
      throw { status: 400, message: "Invalid Google Drive folder URL format." };
    }

    try {
      const folderMeta = await drive.files.get({
        fileId: folderId,
        fields: "name", // We no longer need to check 'permissions' because if the API call succeeds, the user has access!
      });
      console.log(folderMeta,"line no 167");
      
      return { folderId, folderName: folderMeta.data.name };
    } catch (error) {
      console.log(error,"line no 171");
      
      if (error.status === 403 || error.status === 404) {
        throw {
          status: 403,
          message: "The provided Google Drive folder is not accessible by this user or not found.",
        };
      }
      throw {
        status: 500,
        message: "Failed to communicate with Google Drive API.",
      };
    }
  }
}

module.exports = { refreshAccessToken, GoogleDriveProvider };
