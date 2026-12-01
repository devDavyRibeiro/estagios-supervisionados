'use strict';

const { hash } = require('bcryptjs');
const { Op } = require('sequelize');

const senhaPadrao = '123456';
const emailsDemo = [
  'adm@estagios.test',
  'maria.secretaria@estagios.test',
  'carlos.triagem@estagios.test',
  'alan.turing@estagios.test',
  'paulo.freire@estagios.test',
  'ada.lovelace@estagios.test',
  'oscar.niemeyer@estagios.test',
  'roberto.diretor@estagios.test',
  'aluno.cd.regular@estagios.test',
  'aluno.obras.pendencia@estagios.test',
  'aluno.cd.pae@estagios.test',
  'aluno.obras.equivalencia@estagios.test',
  'aluno.obras.equiparacao@estagios.test',
  'aluno.irregular@estagios.test',
];

const cursosDemo = [
  {
    nome: 'Ciência de Dados',
    carga_horaria_estagio: 240,
    permite_equiparacao: true,
  },
  {
    nome: 'Controle de Obras',
    carga_horaria_estagio: 240,
    permite_equiparacao: false,
  },
];

const alunosDemo = [
  {
    email: 'aluno.cd.regular@estagios.test',
    matricula: 'SEED-CD-001',
    curso: 'Ciência de Dados',
    situacao_matricula: 'Regular',
  },
  {
    email: 'aluno.obras.pendencia@estagios.test',
    matricula: 'SEED-OB-002',
    curso: 'Controle de Obras',
    situacao_matricula: 'Regular',
  },
  {
    email: 'aluno.cd.pae@estagios.test',
    matricula: 'SEED-CD-003',
    curso: 'Ciência de Dados',
    situacao_matricula: 'Regular',
  },
  {
    email: 'aluno.obras.equivalencia@estagios.test',
    matricula: 'SEED-OB-004',
    curso: 'Controle de Obras',
    situacao_matricula: 'Regular',
  },
  {
    email: 'aluno.obras.equiparacao@estagios.test',
    matricula: 'SEED-OB-005',
    curso: 'Controle de Obras',
    situacao_matricula: 'Regular',
  },
  {
    email: 'aluno.irregular@estagios.test',
    matricula: 'SEED-OB-006',
    curso: 'Controle de Obras',
    situacao_matricula: 'Irregular',
  },
];

const concedentesDemo = [
  {
    razao_social: 'Tech Analytics Ltda',
    identificador: 'SEED-EMPRESA-001',
    contato: 'contato@techanalytics.test',
    situacao_convenio_declarada: 'Vigente',
  },
  {
    razao_social: 'Construtora Alfa S/A',
    identificador: 'SEED-EMPRESA-002',
    contato: 'estagios@construtoraalfa.test',
    situacao_convenio_declarada: 'Vigente',
  },
  {
    razao_social: 'Instituto de Pesquisa',
    identificador: 'SEED-EMPRESA-003',
    contato: 'pesquisa@instituto.test',
    situacao_convenio_declarada: 'Vigente',
  },
];

const checklistPaeAprovado = [
  'descricao_atividades',
  'tecnicas_ferramentas',
  'carga_horaria_vigencia',
  'compatibilidade_ppc',
  'alinhamento_datas_tce_pae',
  'perfil_concedente',
  'responsabilidade_seguro',
].map((item) => ({ item, conforme: true }));

const cenarios = [
  {
    aluno: 'SEED-CD-001',
    modalidade: 'Estágio Regular',
    concedente: 'SEED-EMPRESA-001',
    responsavel_seguro: 'Concedente',
    status: 'Concluído',
    criada_em: new Date('2026-10-01T10:00:00.000Z'),
    enviada_em: new Date('2026-10-01T10:05:00.000Z'),
    documentos: [
      { tipo: 'TCE', nome_arquivo: 'TCE_Assinado_Exemplo.pdf', arquivo: '1588f1b6-6d5b-428e-a8d5-c3731b4de577.pdf', minuto: 2 },
      { tipo: 'PAE', nome_arquivo: 'PAE_Aprovado_Exemplo.pdf', arquivo: '1a8ab049-5889-4a8f-b479-8afc095da175.pdf', minuto: 3 },
      { tipo: 'RELATORIO_FINAL', nome_arquivo: 'Relatorio_Final_Exemplo.pdf', arquivo: '3893fda2-07e0-4704-a095-03cbf983418a.pdf', minuto: 4000 },
    ],
    historico: [
      { anterior: null, novo: 'Rascunho', autor: 'aluno.cd.regular@estagios.test', motivo: 'Solicitação criada pelo aluno.', minuto: 0 },
      { anterior: 'Rascunho', novo: 'Enviado', autor: 'aluno.cd.regular@estagios.test', motivo: 'Documentação obrigatória enviada pelo aluno.', minuto: 4 },
      { anterior: 'Enviado', novo: 'Em conferência', autor: 'aluno.cd.regular@estagios.test', motivo: 'Solicitação encaminhada para conferência da Secretaria.', minuto: 5 },
      { anterior: 'Em conferência', novo: 'Em análise acadêmica', autor: 'maria.secretaria@estagios.test', motivo: 'Documentação conferida e aprovada pela Secretaria.', minuto: 30 },
      { anterior: 'Em análise acadêmica', novo: 'Aguardando assinatura', autor: 'alan.turing@estagios.test', motivo: 'Checklist técnico-pedagógico conforme; PAE aprovado para assinatura.', minuto: 60 },
      { anterior: 'Aguardando assinatura', novo: 'Formalizado', autor: 'roberto.diretor@estagios.test', motivo: 'Formalização e assinatura simulada concluída pela Direção.', minuto: 90 },
      { anterior: 'Formalizado', novo: 'Em execução', autor: 'roberto.diretor@estagios.test', motivo: 'Estágio liberado para execução após formalização simulada pela Direção. Observações: assinatura acadêmica demonstrativa.', minuto: 91 },
      { anterior: 'Em execução', novo: 'Em avaliação final', autor: 'aluno.cd.regular@estagios.test', motivo: 'Relatório final enviado pelo aluno para avaliação.', minuto: 4000 },
      { anterior: 'Em avaliação final', novo: 'Concluído', autor: 'alan.turing@estagios.test', motivo: 'Relatório final aprovado e encerramento homologado.', minuto: 4100 },
    ],
    pareceres: [
      {
        avaliador: 'alan.turing@estagios.test',
        resultado: 'Deferido',
        justificativa: 'Checklist técnico-pedagógico conforme; PAE aprovado para assinatura.',
        checklist: checklistPaeAprovado,
        minuto: 60,
      },
      {
        avaliador: 'alan.turing@estagios.test',
        resultado: 'Deferido',
        justificativa: 'Relatório final aprovado e carga horária de 240 horas homologada.',
        checklist: { justificativa: 'Relatório final aprovado e carga horária de 240 horas homologada.' },
        minuto: 4100,
      },
    ],
  },
  {
    aluno: 'SEED-OB-002',
    modalidade: 'Estágio Regular',
    concedente: 'SEED-EMPRESA-002',
    responsavel_seguro: 'Concedente',
    status: 'Em conferência',
    criada_em: new Date('2026-10-03T10:00:00.000Z'),
    enviada_em: new Date('2026-10-03T11:21:00.000Z'),
    documentos: [
      { tipo: 'TCE', nome_arquivo: 'TCE_Sem_Assinatura_Exemplo.pdf', arquivo: '55d14c9c-abc7-47ea-8088-6ff2aafad593.pdf', minuto: 2 },
      { tipo: 'PAE', nome_arquivo: 'PAE_Obras_Exemplo.pdf', arquivo: '8a88b43e-3bf0-4aba-b4ec-70397f3b5bb3.pdf', minuto: 3 },
      { tipo: 'TCE', nome_arquivo: 'TCE_Assinado_Corrigido_Exemplo.pdf', arquivo: 'df962065-33be-482a-b4cb-05e8f93b7f89.pdf', minuto: 80 },
    ],
    historico: [
      { anterior: null, novo: 'Rascunho', autor: 'aluno.obras.pendencia@estagios.test', motivo: 'Solicitação criada pelo aluno.', minuto: 0 },
      { anterior: 'Rascunho', novo: 'Enviado', autor: 'aluno.obras.pendencia@estagios.test', motivo: 'Documentação obrigatória enviada pelo aluno.', minuto: 4 },
      { anterior: 'Enviado', novo: 'Em conferência', autor: 'aluno.obras.pendencia@estagios.test', motivo: 'Solicitação encaminhada para conferência da Secretaria.', minuto: 5 },
      { anterior: 'Em conferência', novo: 'Aguardando correção', autor: 'carlos.triagem@estagios.test', motivo: 'Falta assinatura do responsável pela empresa no TCE na página 2', minuto: 30 },
      { anterior: 'Aguardando correção', novo: 'Em conferência', autor: 'aluno.obras.pendencia@estagios.test', motivo: 'Solicitação reenviada pelo aluno após correção de pendências.', minuto: 81 },
    ],
    pareceres: [],
  },
  {
    aluno: 'SEED-CD-003',
    modalidade: 'Estágio Regular',
    concedente: 'SEED-EMPRESA-003',
    responsavel_seguro: 'Instituição',
    status: 'Aguardando correção',
    criada_em: new Date('2026-10-05T10:00:00.000Z'),
    enviada_em: new Date('2026-10-05T10:05:00.000Z'),
    documentos: [
      { tipo: 'TCE', nome_arquivo: 'TCE_Pesquisa_Exemplo.pdf', arquivo: 'aeb8dfbc-1095-42c1-9a4b-40b2cdbe1880.pdf', minuto: 2 },
      { tipo: 'PAE', nome_arquivo: 'PAE_Incompativel_Exemplo.pdf', arquivo: 'ef279bf0-58e8-4c57-8d7b-087a2216c3ae.pdf', minuto: 3 },
    ],
    historico: [
      { anterior: null, novo: 'Rascunho', autor: 'aluno.cd.pae@estagios.test', motivo: 'Solicitação criada pelo aluno.', minuto: 0 },
      { anterior: 'Rascunho', novo: 'Enviado', autor: 'aluno.cd.pae@estagios.test', motivo: 'Documentação obrigatória enviada pelo aluno.', minuto: 4 },
      { anterior: 'Enviado', novo: 'Em conferência', autor: 'aluno.cd.pae@estagios.test', motivo: 'Solicitação encaminhada para conferência da Secretaria.', minuto: 5 },
      { anterior: 'Em conferência', novo: 'Em análise acadêmica', autor: 'maria.secretaria@estagios.test', motivo: 'Documentação conferida e aprovada pela Secretaria.', minuto: 30 },
      { anterior: 'Em análise acadêmica', novo: 'Aguardando correção', autor: 'paulo.freire@estagios.test', motivo: 'As ferramentas declaradas no PAE não possuem aderência com as competências do curso de Ciência de Dados', minuto: 60 },
    ],
    pareceres: [
      {
        avaliador: 'paulo.freire@estagios.test',
        resultado: 'Aguardando correção',
        justificativa: 'As ferramentas declaradas no PAE não possuem aderência com as competências do curso de Ciência de Dados',
        checklist: [
          ...checklistPaeAprovado.filter(({ item }) => item !== 'tecnicas_ferramentas'),
          {
            item: 'tecnicas_ferramentas',
            conforme: false,
            observacao: 'As ferramentas declaradas no PAE não possuem aderência com as competências do curso de Ciência de Dados',
          },
        ],
        minuto: 60,
      },
    ],
  },
  {
    aluno: 'SEED-OB-004',
    modalidade: 'Equivalência Profissional',
    concedente: null,
    responsavel_seguro: null,
    descricao_atividade: 'Atuação profissional em obras, com acompanhamento técnico, leitura de projetos e controle de execução.',
    carga_horaria_solicitada: 240,
    status: 'Parcial',
    criada_em: new Date('2026-10-07T10:00:00.000Z'),
    enviada_em: new Date('2026-10-07T10:05:00.000Z'),
    documentos: [
      { tipo: 'COMPROVANTE_VINCULO', nome_arquivo: 'Carteira_Trabalho_Exemplo.pdf', arquivo: '1588f1b6-6d5b-428e-a8d5-c3731b4de577.pdf', minuto: 2 },
      { tipo: 'DESCRICAO_TECNICA', nome_arquivo: 'Declaracao_Tecnica_Experiencia.pdf', arquivo: '1a8ab049-5889-4a8f-b479-8afc095da175.pdf', minuto: 3 },
    ],
    historico: [
      { anterior: null, novo: 'Rascunho', autor: 'aluno.obras.equivalencia@estagios.test', motivo: 'Solicitação de equivalência profissional criada pelo aluno.', minuto: 0 },
      { anterior: 'Rascunho', novo: 'Enviado', autor: 'aluno.obras.equivalencia@estagios.test', motivo: 'Documentos comprobatórios enviados pelo aluno.', minuto: 4 },
      { anterior: 'Enviado', novo: 'Em conferência', autor: 'aluno.obras.equivalencia@estagios.test', motivo: 'Solicitação encaminhada para conferência da Secretaria.', minuto: 5 },
      { anterior: 'Em conferência', novo: 'Em análise acadêmica', autor: 'carlos.triagem@estagios.test', motivo: 'Documentação comprobatória conferida e encaminhada à Coordenação.', minuto: 30 },
      { anterior: 'Em análise acadêmica', novo: 'Parcial', autor: 'ada.lovelace@estagios.test', motivo: 'Deferimento parcial de 120 horas; as atividades comprovadas atendem parte da carga horária de estágio, mas não demonstram integralmente todas as competências e períodos exigidos pelo PPC.', minuto: 60 },
    ],
    pareceres: [
      {
        avaliador: 'ada.lovelace@estagios.test',
        resultado: 'Deferido Parcialmente',
        justificativa: 'Foram reconhecidas 120 das 240 horas solicitadas. Os documentos comprovam experiência pertinente, mas não demonstram integralmente todas as competências e períodos exigidos pelo PPC.',
        checklist: {
          justificativa: 'Experiência profissional pertinente, com comprovação insuficiente para reconhecimento das 240 horas integrais.',
        },
        horas_reconhecidas: 120,
        minuto: 60,
      },
    ],
  },
  {
    aluno: 'SEED-OB-005',
    modalidade: 'Equiparação Acadêmica',
    concedente: null,
    responsavel_seguro: null,
    descricao_atividade: 'Tentativa de aproveitamento de atividade de monitoria como estágio supervisionado.',
    carga_horaria_solicitada: 240,
    status: 'Indeferido',
    criada_em: new Date('2026-10-09T10:00:00.000Z'),
    enviada_em: null,
    documentos: [
      { tipo: 'OUTRO', nome_arquivo: 'Declaracao_Monitoria_Exemplo.pdf', arquivo: '3893fda2-07e0-4704-a095-03cbf983418a.pdf', minuto: 1 },
    ],
    historico: [
      { anterior: null, novo: 'Rascunho', autor: 'aluno.obras.equiparacao@estagios.test', motivo: 'Registro demonstrativo da tentativa de equiparação acadêmica.', minuto: 0 },
      { anterior: 'Rascunho', novo: 'Indeferido', autor: 'carlos.triagem@estagios.test', motivo: 'Registro demonstrativo: tentativa rejeitada porque o PPC do curso Controle de Obras não prevê equiparação acadêmica.', minuto: 2 },
    ],
    pareceres: [],
  },
];

function dataDoEvento(dataInicial, minuto) {
  return new Date(dataInicial.getTime() + minuto * 60_000);
}

async function inserirEObterId(queryInterface, tabela, dados, transaction) {
  await queryInterface.bulkInsert(tabela, [dados], { transaction });
  const [linhas] = await queryInterface.sequelize.query(
    'SELECT last_insert_rowid() AS id',
    { transaction },
  );
  return Number(linhas[0].id);
}

async function obterOuCriar(queryInterface, tabela, identificador, dados, transaction) {
  const existentes = await queryInterface.select(null, tabela, {
    where: identificador,
    limit: 1,
    transaction,
  });
  if (existentes.length > 0) {
    await queryInterface.bulkUpdate(tabela, dados, identificador, { transaction });
    return existentes[0].id;
  }
  return inserirEObterId(queryInterface, tabela, dados, transaction);
}

/** @type {import('sequelize-cli').Seeder} */
module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      const senhaHash = await hash(senhaPadrao, 10);
      const usuarios = [
        { nome: 'Administrador Técnico', email: 'adm@estagios.test', perfil: 'ADM' },
        { nome: 'Maria Secretaria', email: 'maria.secretaria@estagios.test', perfil: 'SEC' },
        { nome: 'Carlos Triagem', email: 'carlos.triagem@estagios.test', perfil: 'SEC' },
        { nome: 'Prof. Alan Turing', email: 'alan.turing@estagios.test', perfil: 'PROF' },
        { nome: 'Prof. Paulo Freire', email: 'paulo.freire@estagios.test', perfil: 'PROF' },
        { nome: 'Coord. Ada Lovelace', email: 'ada.lovelace@estagios.test', perfil: 'COORD' },
        { nome: 'Coord. Oscar Niemeyer', email: 'oscar.niemeyer@estagios.test', perfil: 'COORD' },
        { nome: 'Diretor Roberto Santos', email: 'roberto.diretor@estagios.test', perfil: 'DIR' },
        { nome: 'Beatriz Almeida', email: 'aluno.cd.regular@estagios.test', perfil: 'ALU' },
        { nome: 'Lucas Ferreira', email: 'aluno.obras.pendencia@estagios.test', perfil: 'ALU' },
        { nome: 'Camila Souza', email: 'aluno.cd.pae@estagios.test', perfil: 'ALU' },
        { nome: 'Rafael Oliveira', email: 'aluno.obras.equivalencia@estagios.test', perfil: 'ALU' },
        { nome: 'Mariana Costa', email: 'aluno.obras.equiparacao@estagios.test', perfil: 'ALU' },
        { nome: 'João Martins', email: 'aluno.irregular@estagios.test', perfil: 'ALU' },
      ];

      const usuarioIds = {};
      for (const usuario of usuarios) {
        usuarioIds[usuario.email] = await obterOuCriar(
          queryInterface,
          'users',
          { email: usuario.email },
          {
            ...usuario,
            senha_hash: senhaHash,
            ativo: true,
          },
          transaction,
        );
      }

      const cursoIds = {};
      for (const curso of cursosDemo) {
        cursoIds[curso.nome] = await obterOuCriar(
          queryInterface,
          'cursos',
          { nome: curso.nome },
          curso,
          transaction,
        );
      }

      const alunoIds = {};
      for (const aluno of alunosDemo) {
        const usuarioId = usuarioIds[aluno.email];
        const cursoId = aluno.curso ? cursoIds[aluno.curso] : null;
        alunoIds[aluno.matricula] = await obterOuCriar(
          queryInterface,
          'alunos',
          { matricula: aluno.matricula },
          {
            usuario_id: usuarioId,
            matricula: aluno.matricula,
            curso_id: cursoId,
            situacao_matricula: aluno.situacao_matricula,
          },
          transaction,
        );
      }

      const concedenteIds = {};
      for (const concedente of concedentesDemo) {
        concedenteIds[concedente.identificador] = await obterOuCriar(
          queryInterface,
          'concedentes',
          { identificador: concedente.identificador },
          {
            ...concedente,
            criado_por: usuarioIds['maria.secretaria@estagios.test'],
          },
          transaction,
        );
      }

      for (const cenario of cenarios) {
        const alunoId = alunoIds[cenario.aluno];
        const linhaSolicitacao = {
          aluno_id: alunoId,
          modalidade: cenario.modalidade,
          curso_id: cursoIds[alunosDemo.find(({ matricula }) => matricula === cenario.aluno).curso],
          status: cenario.status,
          concedente_id: cenario.concedente ? concedenteIds[cenario.concedente] : null,
          responsavel_seguro: cenario.responsavel_seguro,
          descricao_atividade: cenario.descricao_atividade ?? null,
          carga_horaria_solicitada: cenario.carga_horaria_solicitada ?? null,
          criada_em: cenario.criada_em,
          enviada_em: cenario.enviada_em,
        };
        const existentes = await queryInterface.select(null, 'solicitacoes', {
          where: {
            aluno_id: alunoId,
            modalidade: cenario.modalidade,
            criada_em: cenario.criada_em,
          },
          limit: 1,
          transaction,
        });

        let solicitacaoId;
        if (existentes.length > 0) {
          solicitacaoId = existentes[0].id;
          for (const tabela of ['documentos', 'pareceres', 'historico_status']) {
            await queryInterface.bulkDelete(tabela, { solicitacao_id: solicitacaoId }, { transaction });
          }
          await queryInterface.bulkUpdate(
            'solicitacoes',
            linhaSolicitacao,
            { id: solicitacaoId },
            { transaction },
          );
        } else {
          solicitacaoId = await inserirEObterId(
            queryInterface,
            'solicitacoes',
            linhaSolicitacao,
            transaction,
          );
        }

        for (const documento of cenario.documentos) {
          await queryInterface.bulkInsert('documentos', [{
            solicitacao_id: solicitacaoId,
            tipo: documento.tipo,
            nome_arquivo: documento.nome_arquivo,
            caminho_seguro: `private-uploads/${documento.arquivo}`,
            enviado_por: usuarioIds[
              alunosDemo.find(({ matricula }) => matricula === cenario.aluno).email
            ],
            data_envio: dataDoEvento(cenario.criada_em, documento.minuto),
          }], { transaction });
        }

        for (const evento of cenario.historico) {
          await queryInterface.bulkInsert('historico_status', [{
            solicitacao_id: solicitacaoId,
            status_anterior: evento.anterior,
            status_novo: evento.novo,
            autor_id: usuarioIds[evento.autor],
            motivo: evento.motivo,
            data_hora: dataDoEvento(cenario.criada_em, evento.minuto),
          }], { transaction });
        }

        for (const parecer of cenario.pareceres) {
          await queryInterface.bulkInsert('pareceres', [{
            solicitacao_id: solicitacaoId,
            avaliador_id: usuarioIds[parecer.avaliador],
            resultado: parecer.resultado,
            justificativa: parecer.justificativa,
            checklist: JSON.stringify(parecer.checklist),
            horas_reconhecidas: parecer.horas_reconhecidas ?? null,
            data: dataDoEvento(cenario.criada_em, parecer.minuto),
          }], { transaction });
        }
      }

      // RN-01 bloqueia a criação antes de persistir uma solicitação para matrícula irregular.
      // O aluno SEED-OB-006 fica cadastrado para testar esse bloqueio pela API; não há tabela
      // de tentativas recusadas no modelo relacional atual.
      // O cenário do PPC acima é um registro demonstrativo de estado terminal, pois a API
      // também rejeita Equiparação Acadêmica antes de criar a solicitação para esse curso.
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      const alunoIds = {};
      for (const aluno of alunosDemo) {
        const registros = await queryInterface.select(null, 'alunos', {
          where: { matricula: aluno.matricula },
          limit: 1,
          transaction,
        });
        if (registros.length > 0) alunoIds[aluno.matricula] = registros[0].id;
      }

      const solicitacaoIds = [];
      for (const cenario of cenarios) {
        const alunoId = alunoIds[cenario.aluno];
        if (alunoId === undefined) continue;
        const registros = await queryInterface.select(null, 'solicitacoes', {
          where: {
            aluno_id: alunoId,
            modalidade: cenario.modalidade,
            criada_em: cenario.criada_em,
          },
          transaction,
        });
        solicitacaoIds.push(...registros.map(({ id }) => id));
      }

      if (solicitacaoIds.length > 0) {
        for (const tabela of ['documentos', 'pareceres', 'historico_status']) {
          await queryInterface.bulkDelete(
            tabela,
            { solicitacao_id: { [Op.in]: solicitacaoIds } },
            { transaction },
          );
        }
        await queryInterface.bulkDelete(
          'solicitacoes',
          { id: { [Op.in]: solicitacaoIds } },
          { transaction },
        );
      }

      await queryInterface.bulkDelete(
        'alunos',
        { matricula: { [Op.in]: alunosDemo.map(({ matricula }) => matricula) } },
        { transaction },
      );
      await queryInterface.bulkDelete(
        'concedentes',
        { identificador: { [Op.in]: concedentesDemo.map(({ identificador }) => identificador) } },
        { transaction },
      );
      await queryInterface.bulkDelete(
        'users',
        { email: { [Op.in]: emailsDemo } },
        { transaction },
      );
      await queryInterface.bulkDelete(
        'cursos',
        { nome: { [Op.in]: cursosDemo.map(({ nome }) => nome) } },
        { transaction },
      );
    });
  },
};
