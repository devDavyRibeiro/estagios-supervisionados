'use strict';

const alunosDemo = [
  {
    email: 'lee@gmail.com',
    matricula: 'SEED-ALUNO-001',
    curso: 'Desenvolvimento de Software Multiplataforma',
  },
  {
    email: 'caio@gmail.com',
    matricula: 'SEED-ALUNO-002',
    curso: 'Ciências de Dados para Negócios',
  },
  {
    email: 'ana@gmail.com',
    matricula: 'SEED-ALUNO-003',
    curso: 'Controle de Obras',
  },
];

/** @type {import('sequelize-cli').Seeder} */
module.exports = {
  async up(queryInterface) {
    const registros = await Promise.all(alunosDemo.map(async (aluno) => {
      const [usuarios, cursos] = await Promise.all([
        queryInterface.select(null, 'users', {
          attributes: ['id'],
          where: { email: aluno.email },
          limit: 1,
        }),
        queryInterface.select(null, 'cursos', {
          attributes: ['id'],
          where: { nome: aluno.curso },
          limit: 1,
        }),
      ]);

      if (usuarios.length === 0) {
        throw new Error(`O usuário ${aluno.email} não foi encontrado.`);
      }
      if (cursos.length === 0) {
        throw new Error(`O curso "${aluno.curso}" não foi encontrado.`);
      }

      return {
        usuario_id: usuarios[0].id,
        matricula: aluno.matricula,
        curso_id: cursos[0].id,
        situacao_matricula: 'Regular',
      };
    }));

    await queryInterface.bulkInsert('alunos', registros);

    await queryInterface.bulkUpdate('alunos',{
      situacao_matricula:'Irregular'
      },{
        matricula:'SEED-ALUNO-003'
      }
    )
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('alunos', {
      matricula: {
        [Sequelize.Op.in]: alunosDemo.map(({ matricula }) => matricula),
      },
    });
  },
};
