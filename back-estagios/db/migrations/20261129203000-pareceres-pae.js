'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('pareceres', {
      id: {
        type: Sequelize.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      solicitacao_id: {
        type: Sequelize.DataTypes.INTEGER,
        allowNull: false,
        references: { model: 'solicitacoes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      avaliador_id: {
        type: Sequelize.DataTypes.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      resultado: {
        type: Sequelize.DataTypes.STRING(50),
        allowNull: false,
      },
      justificativa: {
        type: Sequelize.DataTypes.TEXT,
        allowNull: false,
      },
      checklist: {
        type: Sequelize.DataTypes.JSON,
        allowNull: false,
      },
      data: {
        type: Sequelize.DataTypes.DATE,
        allowNull: false,
      },
    });

    await queryInterface.addIndex('pareceres', ['solicitacao_id', 'data']);
  },

  async down(queryInterface) {
    await queryInterface.dropTable('pareceres');
  },
};
