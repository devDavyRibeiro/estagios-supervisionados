'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('solicitacoes', {
      id: {
        type: Sequelize.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      aluno_id: {
        type: Sequelize.DataTypes.INTEGER,
        allowNull: false,
        references: { model: 'alunos', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      modalidade: {
        type: Sequelize.DataTypes.STRING(50),
        allowNull: false,
      },
      curso_id: {
        type: Sequelize.DataTypes.INTEGER,
        allowNull: false,
        references: { model: 'cursos', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      status: {
        type: Sequelize.DataTypes.STRING(50),
        allowNull: false,
      },
      concedente_id: {
        type: Sequelize.DataTypes.INTEGER,
        allowNull: false,
        references: { model: 'concedentes', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      responsavel_seguro: {
        type: Sequelize.DataTypes.STRING(50),
        allowNull: false,
      },
      criada_em: {
        type: Sequelize.DataTypes.DATE,
        allowNull: false,
      },
      enviada_em: {
        type: Sequelize.DataTypes.DATE,
        allowNull: true,
      },
    });

    await queryInterface.createTable('documentos', {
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
      tipo: {
        type: Sequelize.DataTypes.STRING(50),
        allowNull: false,
      },
      nome_arquivo: {
        type: Sequelize.DataTypes.STRING(255),
        allowNull: false,
      },
      caminho_seguro: {
        type: Sequelize.DataTypes.STRING(255),
        allowNull: false,
      },
      enviado_por: {
        type: Sequelize.DataTypes.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      data_envio: {
        type: Sequelize.DataTypes.DATE,
        allowNull: false,
      },
    });

    await queryInterface.createTable('historico_status', {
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
      status_anterior: {
        type: Sequelize.DataTypes.STRING(50),
        allowNull: true,
      },
      status_novo: {
        type: Sequelize.DataTypes.STRING(50),
        allowNull: false,
      },
      autor_id: {
        type: Sequelize.DataTypes.INTEGER,
        allowNull: false,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      motivo: {
        type: Sequelize.DataTypes.TEXT,
        allowNull: false,
      },
      data_hora: {
        type: Sequelize.DataTypes.DATE,
        allowNull: false,
      },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('historico_status');
    await queryInterface.dropTable('documentos');
    await queryInterface.dropTable('solicitacoes');
  },
};
