'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('repositories', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      org_id: {
        type: Sequelize.UUID,
        allowNull: false,
      },
      created_by: {
        type: Sequelize.UUID,
        allowNull: true,
      },
      repository_name: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      provider_type: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      root_link: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      status: {
        type: Sequelize.STRING(50),
        defaultValue: 'ACTIVE',
      },
      sync_enabled: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      last_sync_cursor: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      last_sync_time: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      last_successful_sync: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      last_failed_sync: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      last_error_message: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      total_resources: {
        type: Sequelize.BIGINT,
        defaultValue: 0,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      }
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('repositories');
  }
};