'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('resource_metadata', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      resource_id: {
        type: Sequelize.UUID,
        allowNull: false,
        references: {
          model: 'resources',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      metadata_key: {
        type: Sequelize.STRING(255),
        allowNull: false,
      },
      metadata_value: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      confidence_score: {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: true,
      },
      source: {
        type: Sequelize.STRING(50),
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
    await queryInterface.dropTable('resource_metadata');
  }
};