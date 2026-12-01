'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const aluno = await queryInterface.describeTable('alunos');
    if (!aluno.curso_id.allowNull) {
      await queryInterface.changeColumn('alunos', 'curso_id', {
        type: Sequelize.DataTypes.INTEGER,
        allowNull: true,
        references: { model: 'cursos', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      });
    }

    await queryInterface.sequelize.query(`
      UPDATE alunos
      SET situacao_matricula = CASE
        WHEN curso_id IS NULL OR LOWER(TRIM(situacao_matricula)) = 'irregular'
          THEN 'Irregular'
        WHEN LOWER(TRIM(situacao_matricula)) = 'regular' THEN 'Regular'
        ELSE situacao_matricula
      END
    `);
  },

  async down(queryInterface, Sequelize) {
    const [rows] = await queryInterface.sequelize.query(
      'SELECT COUNT(*) AS total FROM alunos WHERE curso_id IS NULL',
    );
    if (Number(rows[0].total) > 0) {
      throw new Error('Não é possível reverter: existem alunos sem curso cadastrado.');
    }

    await queryInterface.changeColumn('alunos', 'curso_id', {
      type: Sequelize.DataTypes.INTEGER,
      allowNull: false,
      references: { model: 'cursos', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'RESTRICT',
    });
  },
};
