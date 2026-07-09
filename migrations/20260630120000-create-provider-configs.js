'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('provider_configs', {
      id: {
        type: Sequelize.UUID,
        defaultValue: Sequelize.UUIDV4,
        primaryKey: true,
        allowNull: false,
      },
      provider_type: {
        type: Sequelize.STRING(50),
        allowNull: false,
        unique: true,
      },
      max_concurrent_syncs: {
        type: Sequelize.INTEGER,
        defaultValue: 5,
      },
      max_requests_per_minute: {
        type: Sequelize.INTEGER,
        defaultValue: 100,
      },
      max_requests_per_day: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      retry_delay_seconds: {
        type: Sequelize.INTEGER,
        defaultValue: 60,
      },
      enabled: {
        type: Sequelize.BOOLEAN,
        defaultValue: true,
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
    await queryInterface.dropTable('provider_configs');
  }
};