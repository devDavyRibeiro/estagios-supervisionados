'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('concedentes', 'criado_por', {
      type: Sequelize.DataTypes.INTEGER,
      allowNull: true,
      references: { model: 'users', key: 'id' },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    });
  },

  async down(queryInterface) {
    if (queryInterface.sequelize.getDialect() === 'sqlite') {
      // Avoid Sequelize's SQLite table-rebuild strategy, which conflicts with
      // foreign keys referencing concedentes.
      // Remove the temporary table left by a previous failed rebuild, if present.
      await queryInterface.sequelize.query(
        'DROP TABLE IF EXISTS "concedentes_backup";',
      );
      await queryInterface.sequelize.query(
        'ALTER TABLE "concedentes" DROP COLUMN "criado_por";',
      );
      return;
    }

    await queryInterface.removeColumn('concedentes', 'criado_por');
  },
};
