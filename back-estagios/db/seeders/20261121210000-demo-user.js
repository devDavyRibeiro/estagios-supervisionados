'use strict';
require('dotenv').config()
function obterSenhaHash() {
  const senhaHash = process.env.HASH_SENHA
  if (!senhaHash) {
    throw new Error('Defina HASH_SENHA antes de executar as seeds de usuários.')
  }
  return senhaHash
}

/** @type {import('sequelize-cli').Seeder} */
module.exports = {
  async up(queryInterface) {
    const senhaHash = obterSenhaHash()
    await queryInterface.bulkInsert('users', [
      {
        nome: 'Davy Ribeiro',
        email: 'davy.oliv.ribeiro@gmail.com',
        senha_hash: senhaHash,
        perfil: 'ALU',
        ativo: true,
      },
      {
        nome: 'Claúdia Levato de Souza',
        email: 'claudia.sec@estagios.com',
        senha_hash: senhaHash,
        perfil: 'SEC',
        ativo: true,
      },
      {
        nome: 'Administrador',
        email: 'adm@estagios.com',
        senha_hash: senhaHash,
        perfil: 'ADM',
        ativo: true,
      },
      {
        nome: 'Letícia Ramos Neto',
        email: 'lee@gmail.com',
        senha_hash: senhaHash,
        perfil: 'ALU',
        ativo: true,
      },
      {
        nome: 'Caio Belmonte Oliveira',
        email: 'caio@gmail.com',
        senha_hash: senhaHash,
        perfil: 'ALU',
        ativo: true,
      },
      {
        nome: 'Ana Beatriz Mattos',
        email: 'ana@gmail.com',
        senha_hash: senhaHash,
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
