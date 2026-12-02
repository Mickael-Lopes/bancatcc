import { useCallback, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Bell, CalendarCheck, CheckCheck, FileUp, Mail, Trophy } from 'lucide-react';
import Alert from '../components/Alert';
import Badge from '../components/Badge';
import Button from '../components/Button';
import CabecalhoPagina from '../components/CabecalhoPagina';
import Carregando from '../components/Carregando';
import EstadoVazio from '../components/EstadoVazio';
import { useSessaoAtiva } from '../contexts/sessao';
import { useRecurso } from '../hooks/useRecurso';
import { useContextoLayout } from '../layouts/contextoLayout';
import type { Notificacao, TipoNotificacao } from '../models/Notificacao';
import { notificacaoService } from '../services/notificacaoService';
import { formatarDataHora, formatarRotulo } from '../utils/formatar';

type Filtro = 'TODAS' | 'NAO_LIDAS';

const iconePorTipo: Record<TipoNotificacao, LucideIcon> = {
  CONVITE: Mail,
  AGENDAMENTO: CalendarCheck,
  LEMBRETE: Bell,
  ENVIO_ARQUIVO: FileUp,
  RESULTADO: Trophy,
};

export default function Notificacoes() {
  const { usuario } = useSessaoAtiva();
  const { atualizarNaoLidas } = useContextoLayout();
  const buscar = useCallback(() => notificacaoService.listarPorUsuario(usuario.id), [usuario.id]);
  const { dados: notificacoes, carregando, erro, recarregar } = useRecurso<Notificacao[]>(buscar, []);
  const [filtro, setFiltro] = useState<Filtro>('TODAS');
  const [processando, setProcessando] = useState(false);
  const [falha, setFalha] = useState('');

  const naoLidas = notificacoes.filter((n) => !n.lida);
  const visiveis = filtro === 'TODAS' ? notificacoes : naoLidas;

  async function marcar(ids: number[]) {
    setProcessando(true);
    setFalha('');
    try {
      await Promise.all(ids.map((id) => notificacaoService.marcarComoLida(id)));
      recarregar();
      atualizarNaoLidas();
    } catch (e) {
      setFalha(e instanceof Error ? e.message : 'Erro ao atualizar as notificações.');
    } finally {
      setProcessando(false);
    }
  }

  return (
    <>
      <CabecalhoPagina
        sobretitulo="AVISOS"
        titulo="Notificações"
        descricao="Convites, agendamentos, envios de arquivo e resultados relacionados a você."
        acoes={
          naoLidas.length > 0 && (
            <Button variant="outline-primary" onClick={() => void marcar(naoLidas.map((n) => n.id))} carregando={processando}>
              <CheckCheck size={16} /> Marcar todas como lidas
            </Button>
          )
        }
      />
      {(erro || falha) && <Alert variant="danger">{erro || falha}</Alert>}
      <div className="filter-tabs">
        <button type="button" className={filtro === 'TODAS' ? 'active' : ''} onClick={() => setFiltro('TODAS')}>
          Todas ({notificacoes.length})
        </button>
        <button type="button" className={filtro === 'NAO_LIDAS' ? 'active' : ''} onClick={() => setFiltro('NAO_LIDAS')}>
          Não lidas ({naoLidas.length})
        </button>
      </div>
      {carregando ? (
        <Carregando />
      ) : visiveis.length === 0 ? (
        <EstadoVazio titulo={filtro === 'NAO_LIDAS' ? 'Tudo em dia' : 'Nenhuma notificação'} descricao="Os avisos do sistema aparecem aqui." />
      ) : (
        <ul className="lista-notificacoes surface">
          {visiveis.map((n) => {
            const Icone = iconePorTipo[n.tipo];
            return (
              <li key={n.id} className={n.lida ? '' : 'nao-lida'}>
                <span className="icone-notificacao">
                  <Icone size={18} />
                </span>
                <div className="flex-grow-1">
                  <div className="d-flex gap-2 align-items-center flex-wrap mb-1">
                    <Badge variant={n.lida ? 'secondary' : 'primary'}>{formatarRotulo(n.tipo)}</Badge>
                    {!n.lida && <span className="ponto-novo">Nova</span>}
                    <small className="text-muted">{formatarDataHora(n.enviadaEm)}</small>
                  </div>
                  <p className="mb-0">{n.mensagem}</p>
                </div>
                {!n.lida && (
                  <Button size="sm" variant="outline-secondary" onClick={() => void marcar([n.id])} disabled={processando}>
                    Marcar como lida
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
