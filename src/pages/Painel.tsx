import { useSessaoAtiva } from '../contexts/sessao';
import PainelAluno from './PainelAluno';
import PainelCoordenador from './PainelCoordenador';
import PainelProfessor from './PainelProfessor';

export default function Painel() {
  const { usuario } = useSessaoAtiva();
  if (usuario.perfil === 'ALUNO') return <PainelAluno />;
  if (usuario.perfil === 'PROFESSOR') return <PainelProfessor />;
  return <PainelCoordenador />;
}
