import { Component, EventEmitter, Input, Output } from '@angular/core'
import type { ItemChecklistPae } from '../core/api.types'

export interface EstadoChecklistPae {
  item: ItemChecklistPae
  conforme: boolean | null
  observacao?: string
}

interface CriterioChecklist {
  item: ItemChecklistPae
  descricao: string
}

interface CategoriaChecklist {
  titulo: string
  criterios: CriterioChecklist[]
}

@Component({
  selector: 'app-pae-checklist-form',
  standalone: true,
  templateUrl: './pae-checklist-form.component.html',
})
export class PaeChecklistFormComponent {
  @Input() checklist: EstadoChecklistPae[] = []
  @Output() checklistChange = new EventEmitter<EstadoChecklistPae[]>()

  readonly categorias: CategoriaChecklist[] = [
    {
      titulo: 'Validação do PAE',
      criterios: [
        { item: 'descricao_atividades', descricao: 'Clareza e detalhamento da descrição das atividades.' },
        { item: 'tecnicas_ferramentas', descricao: 'Coerência das técnicas e ferramentas empregadas.' },
        { item: 'carga_horaria_vigencia', descricao: 'Carga horária e período de vigência previstos.' },
        { item: 'compatibilidade_ppc', descricao: 'Compatibilidade pedagógica com o Projeto Pedagógico do Curso (PPC).' },
      ],
    },
    {
      titulo: 'Conferência de apoio do TCE',
      criterios: [
        { item: 'alinhamento_datas_tce_pae', descricao: 'Alinhamento das datas de início e fim entre TCE e PAE.' },
        { item: 'perfil_concedente', descricao: 'Coerência do plano com o perfil da empresa concedente.' },
        { item: 'responsabilidade_seguro', descricao: 'Responsabilidade do seguro de acidentes declarada corretamente.' },
      ],
    },
  ]

  estado(item: ItemChecklistPae): boolean | null {
    return this.checklist.find((criterio) => criterio.item === item)?.conforme ?? null
  }

  observacao(item: ItemChecklistPae): string {
    return this.checklist.find((criterio) => criterio.item === item)?.observacao ?? ''
  }

  alterarEstado(item: ItemChecklistPae, conforme: boolean): void {
    this.emitirAtualizacao(item, (criterio) => ({ ...criterio, conforme }))
  }

  alterarObservacao(item: ItemChecklistPae, event: Event): void {
    const observacao = (event.target as HTMLTextAreaElement).value
    this.emitirAtualizacao(item, (criterio) => ({ ...criterio, observacao }))
  }

  private emitirAtualizacao(
    item: ItemChecklistPae,
    alterar: (criterio: EstadoChecklistPae) => EstadoChecklistPae,
  ): void {
    this.checklistChange.emit(this.checklist.map((criterio) =>
      criterio.item === item ? alterar(criterio) : criterio,
    ))
  }
}
