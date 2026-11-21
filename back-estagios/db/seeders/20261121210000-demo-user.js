'use strict';

/** @type {import('sequelize-cli').Seeder} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkInsert('users', [
      {
        nome: 'Usuário de demonstração',
        email: 'demo@estagios.local',
        // Hash bcrypt de exemplo para a senha "password". Troque em ambientes reais.
        senha_hash: '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
        perfil: 'aluno',
        ativo: true,
      },
    ])
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', {
      email: 'demo@estagios.local',
    })
  },
}
