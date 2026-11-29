'use strict';

const alunosDemo = [
  {
    email: 'lee@gmail.com',
    matricula: 'SEED-ALUNO-001',
    curso: 'Desenvolvimento de Software Multiplataforma',
    situacao_matricula: 'Regular',
  },
  {
    email: 'caio@gmail.com',
    matricula: 'SEED-ALUNO-002',
    curso: 'Ciências de Dados para Negócios',
    situacao_matricula: 'Regular',
  },
  {
    email: 'ana@gmail.com',
    matricula: 'SEED-ALUNO-003',
    situacao_matricula: 'Irregular',
  },
  {
    email: 'davy.oliv.ribeiro@gmail.com',
    matricula: 'SEED-ALUNO-004',
    situacao_matricula: 'Irregular',
  },
];

/** @type {import('sequelize-cli').Seeder} */
module.exports = {
  async up(queryInterface) {
    const registros = await Promise.all(alunosDemo.map(async (aluno) => {
      const usuarios = await queryInterface.select(null, 'users', {
        attributes: ['id'],
        where: { email: aluno.email },
        limit: 1,
      });

      if (usuarios.length === 0) {
        throw new Error(`O usuário ${aluno.email} não foi encontrado.`);
      }

      let cursoId = null;
      if (aluno.curso) {
        const cursos = await queryInterface.select(null, 'cursos', {
          attributes: ['id'],
          where: { nome: aluno.curso },
          limit: 1,
        });
        if (cursos.length === 0) {
          throw new Error(`O curso "${aluno.curso}" não foi encontrado.`);
        }
        cursoId = cursos[0].id;
      }

      return {
        usuario_id: usuarios[0].id,
        matricula: aluno.matricula,
        curso_id: cursoId,
        situacao_matricula: cursoId === null ? 'Irregular' : aluno.situacao_matricula,
      };
    }));

    await queryInterface.bulkInsert('alunos', registros);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('alunos', {
      matricula: {
        [Sequelize.Op.in]: alunosDemo.map(({ matricula }) => matricula),
      },
    });
  },
};
