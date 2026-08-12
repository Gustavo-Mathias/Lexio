import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { casesService } from '@/services/cases.service'
import api from '@/lib/axios'
import { PIPELINE, reachableIndex, stageRoute } from '@/lib/pipeline'
import { PipelineStepper } from '@/components/case/PipelineStepper'

export function DocumentosPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()

  const [contexto, setContexto] = useState('')

  const { data: legalCase } = useQuery({
    queryKey: ['case', id],
    queryFn: () => casesService.get(id!),
    enabled: !!id,
  })

  useEffect(() => {
    if (legalCase?.resumoFatos) setContexto(legalCase.resumoFatos)
  }, [legalCase?.resumoFatos])

  const { data: pecas = [] } = useQuery<{ id: string }[]>({
    queryKey: ['pecas', id],
    queryFn: () => api.get(`/api/casos/${id}/pecas`).then((r) => r.data),
    enabled: !!id,
  })
  const currentIdx = reachableIndex(legalCase, pecas.length > 0)
  const stageIdx = PIPELINE.findIndex((s) => s.key === 'documentos')

  const salvarContexto = useMutation({
    mutationFn: () => casesService.update(id!, { resumoFatos: contexto }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['case', id] }),
  })

  return (
    <div className="doc-page">
      <header className="new-case-header">
        <button className="back-btn" onClick={() => navigate(`/cases/${id}`)}>
          <ArrowLeft size={16} /> Voltar ao caso
        </button>
        <div style={{ flex: 1 }} />
        <Button onClick={() => navigate(`/cases/${id}/pecas`)}>
          Continuar para Gerar Peças <ArrowRight size={15} />
        </Button>
      </header>

      <PipelineStepper
        label="Documentos"
        subtitle="Descreva os fatos que embasam a peça."
        viewedIdx={stageIdx}
        currentPipelineIdx={currentIdx}
        progressoPct={Math.round((currentIdx / (PIPELINE.length - 1)) * 100)}
        podeVoltar={stageIdx > 0}
        podeAvancarView={stageIdx < currentIdx}
        onIrParaIdx={(idx) => navigate(stageRoute(id!, PIPELINE[idx].key))}
        onIrParaEtapa={(key) => navigate(stageRoute(id!, key))}
      />

      <div className="doc-page-body">
        <div className="doc-page-main">
          <div>
            <h1>Documentos</h1>
            <p className="new-case-card-sub" style={{ paddingBottom: 0, border: 'none' }}>
              Descreva os fatos do caso — é a partir daqui que a Orbian gera a peça.
            </p>
          </div>

          <div className="doc-page-row">
            <section className="new-case-card doc-context-card" style={{ flex: '1 1 0' }}>
              <p className="section-label-lg" style={{ fontSize: 15 }}>Contexto da Execução</p>
              <p style={{ fontSize: 12.5, color: 'var(--muted)', marginBottom: 10 }}>
                Descreva os fatos relevantes, acontecimentos principais e objetivo da próxima peça.
              </p>
              <textarea
                rows={3}
                value={contexto}
                onChange={(e) => setContexto(e.target.value)}
                onBlur={() => contexto !== (legalCase?.resumoFatos ?? '') && salvarContexto.mutate()}
                placeholder="Descreva o que aconteceu neste caso, os pontos importantes e o objetivo jurídico desta execução..."
              />
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}
