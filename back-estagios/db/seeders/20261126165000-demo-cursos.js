'use strict';

const cursosDemo = [
  {
    nome: 'Desenvolvimento de Software Multiplataforma',
    carga_horaria_estagio: 240,
    permite_equiparacao: true,
  },
  {
    nome: 'Ciências de Dados para Negócios',
    carga_horaria_estagio: 240,
    permite_equiparacao: true,
  },
  {
    nome: 'Controle de Obras',
    carga_horaria_estagio: 240,
    permite_equiparacao: false,
  },
];

/** @type {import('sequelize-cli').Seeder} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkInsert('cursos', cursosDemo);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('cursos', {
      nome: {
        [Sequelize.Op.in]: cursosDemo.map(({ nome }) => nome),
      },
    });
  },
};
