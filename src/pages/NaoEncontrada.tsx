import { Link } from 'react-router-dom';
import EstadoVazio from '../components/EstadoVazio';

export default function NaoEncontrada() {
  return (
    <EstadoVazio titulo="Página não encontrada" descricao="O endereço acessado não existe ou foi movido.">
      <Link className="btn btn-primary" to="/">
        Voltar ao painel
      </Link>
    </EstadoVazio>
  );
}
