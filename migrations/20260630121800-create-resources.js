'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('resources', {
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
      provider_file_id: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      provider_parent_id: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      is_resource_processed: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      title: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      file_name: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      file_extension: {
        type: Sequelize.STRING(50),
        allowNull: true,
      },
      file_size: {
        type: Sequelize.BIGINT,
        allowNull: true,
      },
      folder_path: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      canonical_url: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      downloadable_url: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      checksum: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      provider_created_time: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      provider_modified_time: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      subject: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      is_public: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
      },
      processing_status: {
        type: Sequelize.STRING(50),
        defaultValue: 'DISCOVERED',
      },
      review_status: {
        type: Sequelize.STRING(50),
        allowNull: true,
      },
      deleted_at: {
        type: Sequelize.DATE,
        allowNull: true,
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

    // Create the unique composite index defined in your model
    await queryInterface.addIndex('resources', ['repository_id', 'provider_file_id'], {
      unique: true,
      name: 'unq_resource',
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.dropTable('resources');
  }
};