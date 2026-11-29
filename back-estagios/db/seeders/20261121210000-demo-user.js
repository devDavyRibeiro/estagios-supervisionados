'use strict';

const { hash } = require('bcryptjs');

require('dotenv').config()
function obterSalt() {
  const Hash = process.env.HASH
  if (!Hash) {
    throw new Error('Defina HASH_ antes de executar as seeds de usuários.')
  }
  return Hash
}

/** @type {import('sequelize-cli').Seeder} */
module.exports = {
  async up(queryInterface) {
    const HASH = obterSalt();
    await queryInterface.bulkInsert('users', [
      {
        nome: 'Davy Ribeiro',
        email: 'davy.oliv.ribeiro@gmail.com',
        senha_hash: await hash('1234',10),
        perfil: 'ALU',
        ativo: true,
      },
      {
        nome: 'Claúdia Levato de Souza',
        email: 'claudia.sec@estagios.com',
        senha_hash: await hash('1234',10),
        perfil: 'SEC',
        ativo: true,
      },
      {
        nome: 'Administrador',
        email: 'adm@estagios.com',
        senha_hash: await hash('1234',10),
        perfil: 'ADM',
        ativo: true,
      },
      {
        nome: 'Letícia Ramos Neto',
        email: 'lee@gmail.com',
        senha_hash: await hash('1234',10),
        perfil: 'ALU',
        ativo: true,
      },
      {
        nome: 'Caio Belmonte Oliveira',
        email: 'caio@gmail.com',
        senha_hash: await hash('1234',10),
        perfil: 'ALU',
        ativo: true,
      },
      {
        nome: 'Ana Beatriz Mattos',
        email: 'ana@gmail.com',
        senha_hash: await hash('1234',10),
        perfil: 'ALU',
        ativo: true,
      },
    ])
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('users', {
      email: {
        [Sequelize.Op.in]: [
          'davy.oliv.ribeiro@gmail.com',
          'claudia.sec@estagios.com',
          'adm@estagios.com',
          'lee@gmail.com',
          'caio@gmail.com',
          'ana@gmail.com',
        ],
      },
    })
  },
}
