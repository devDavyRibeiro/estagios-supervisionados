'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('cursos', {
      id: {
        type: Sequelize.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      nome: {
        type: Sequelize.DataTypes.STRING(150),
        allowNull: false,
      },
      carga_horaria_estagio: {
        type: Sequelize.DataTypes.INTEGER,
        allowNull: false,
      },
      permite_equiparacao: {
        type: Sequelize.DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
    });

    await queryInterface.createTable('concedentes', {
      id: {
        type: Sequelize.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      razao_social: {
        type: Sequelize.DataTypes.STRING(150),
        allowNull: false,
      },
      identificador: {
        type: Sequelize.DataTypes.STRING(50),
        allowNull: false,
        unique: true,
      },
      contato: {
        type: Sequelize.DataTypes.STRING(100),
        allowNull: false,
      },
      situacao_convenio_declarada: {
        type: Sequelize.DataTypes.STRING(50),
        allowNull: false,
      },
    });

    await queryInterface.createTable('alunos', {
      id: {
        type: Sequelize.DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      usuario_id: {
        type: Sequelize.DataTypes.INTEGER,
        allowNull: false,
        unique: true,
        references: { model: 'users', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      matricula: {
        type: Sequelize.DataTypes.STRING(50),
        allowNull: false,
        unique: true,
      },
      curso_id: {
        type: Sequelize.DataTypes.INTEGER,
        allowNull: false,
        references: { model: 'cursos', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      situacao_matricula: {
        type: Sequelize.DataTypes.STRING(50),
        allowNull: false,
      },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('alunos');
    await queryInterface.dropTable('concedentes');
    await queryInterface.dropTable('cursos');
  },
};
