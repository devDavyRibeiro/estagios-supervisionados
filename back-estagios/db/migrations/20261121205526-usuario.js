'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('users', {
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
      email: {
        type: Sequelize.DataTypes.STRING(150),
        allowNull: false,
      },
      senha_hash: {
        type: Sequelize.DataTypes.STRING(255),
        allowNull: false,
      },
      perfil: {
        type: Sequelize.DataTypes.STRING(50),
        allowNull: false,
      },
      ativo: {
        type: Sequelize.DataTypes.BOOLEAN,
        allowNull: false,
      },
    })
  },

  async down(queryInterface) {
    await queryInterface.dropTable('users')
  },
}
