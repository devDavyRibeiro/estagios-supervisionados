'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn('solicitacoes', 'concedente_id', {
      type: Sequelize.DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'concedentes', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    });
    await queryInterface.changeColumn('solicitacoes', 'responsavel_seguro', {
      type: Sequelize.DataTypes.STRING(50),
      allowNull: true,
    });
    await queryInterface.addColumn('solicitacoes', 'descricao_atividade', {
      type: Sequelize.DataTypes.TEXT,
      allowNull: true,
    });
    await queryInterface.addColumn('solicitacoes', 'carga_horaria_solicitada', {
      type: Sequelize.DataTypes.INTEGER,
      allowNull: true,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.removeColumn('solicitacoes', 'carga_horaria_solicitada');
    await queryInterface.removeColumn('solicitacoes', 'descricao_atividade');
    await queryInterface.changeColumn('solicitacoes', 'responsavel_seguro', {
      type: Sequelize.DataTypes.STRING(50),
      allowNull: false,
    });
    await queryInterface.changeColumn('solicitacoes', 'concedente_id', {
      type: Sequelize.DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'concedentes', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    });
  },
};
