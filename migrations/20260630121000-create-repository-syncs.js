'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('repository_syncs', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      repository_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'repositories',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      sync_type: {
        type: Sequelize.STRING(20),
        allowNull: false,
      },
      status: {
        type: Sequelize.STRING(20),
        allowNull: false,
      },
      previous_cursor: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      next_cursor: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      total_files_scanned: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      files_added: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      files_updated: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      files_deleted: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      total_failures: {
        type: Sequelize.INTEGER,
        defaultValue: 0,
      },
      duration_ms: {
        type: Sequelize.BIGINT,
        allowNull: true,
      },
      error_message: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      start_time: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      end_time: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      }
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('repository_syncs');
  }
};