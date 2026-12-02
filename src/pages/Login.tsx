import { useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import Alert from '../components/Alert';
import Button from '../components/Button';
import Input from '../components/Input';
import { useSessao } from '../contexts/sessao';

interface CamposLogin {
  email: string;
  senha: string;
}

type ErrosLogin = Partial<Record<keyof CamposLogin, string>>;

const usuariosTeste = [
  { perfil: 'Aluno', email: 'ana@univ.edu.br' },
  { perfil: 'Professor', email: 'carlos@univ.edu.br' },
  { perfil: 'Coordenador', email: 'helena@univ.edu.br' },
];

function validar(campos: CamposLogin): ErrosLogin {
  const erros: ErrosLogin = {};
  if (!campos.email.trim()) erros.email = 'Informe o e-mail.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(campos.email.trim())) erros.email = 'Digite um e-mail válido.';
  if (!campos.senha) erros.senha = 'Informe a senha.';
  return erros;
}

export default function Login() {
  const { sessao, entrar } = useSessao();
  const navegar = useNavigate();
  const local = useLocation();
  const [campos, setCampos] = useState<CamposLogin>({ email: '', senha: '' });
  const [erros, setErros] = useState<ErrosLogin>({});
  const [erroGeral, setErroGeral] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (sessao) return <Navigate to="/" replace />;

  function alterar(e: ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setCampos((anterior) => ({ ...anterior, [name]: value }));
    setErros((anterior) => ({ ...anterior, [name]: undefined }));
  }

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const encontrados = validar(campos);
    setErros(encontrados);
    if (Object.keys(encontrados).length > 0) return;
    setEnviando(true);
    setErroGeral('');
    try {
      await entrar(campos.email, campos.senha);
      const destino = (local.state as { de?: string } | null)?.de ?? '/';
      navegar(destino, { replace: true });
    } catch (erro) {
      setErroGeral(erro instanceof Error ? erro.message : 'Não foi possível entrar.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-lado">
        <span className="brand">
          <span>
            <GraduationCap size={23} />
          </span>
          bancatcc<span className="brand-dot">.</span>
        </span>
        <div>
          <span className="hero-tag">
            <span /> TRABALHO DE CONCLUSÃO DE CURSO
          </span>
          <h2>Do PDF à defesa, sem planilha e sem troca de e-mails.</h2>
          <p>Envie as versões do trabalho, combine a banca com os professores e acompanhe a nota final em um só lugar.</p>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-ring" />
          <div className="hero-leaf" />
        </div>
      </section>
      <section className="login-form">
        <div className="surface login-card">
          <span className="eyebrow">BEM-VINDO DE VOLTA</span>
          <h1 className="mt-2">Entrar</h1>
          <p>Use o e-mail institucional e a senha cadastrada.</p>
          {erroGeral && <Alert variant="danger">{erroGeral}</Alert>}
          <form onSubmit={enviar} noValidate>
            <Input
              label="E-mail"
              name="email"
              type="email"
              autoComplete="username"
              placeholder="nome@univ.edu.br"
              value={campos.email}
              onChange={alterar}
              error={erros.email}
              disabled={enviando}
            />
            <Input
              label="Senha"
              name="senha"
              type="password"
              autoComplete="current-password"
              value={campos.senha}
              onChange={alterar}
              error={erros.senha}
              disabled={enviando}
            />
            <Button type="submit" className="w-100" carregando={enviando}>
              {enviando ? 'Entrando…' : 'Entrar'}
            </Button>
          </form>
          <div className="usuarios-teste">
            <span className="eyebrow">USUÁRIOS DE TESTE · SENHA 123</span>
            {usuariosTeste.map((u) => (
              <button
                key={u.email}
                type="button"
                onClick={() => {
                  setCampos({ email: u.email, senha: '123' });
                  setErros({});
                }}
              >
                <strong>{u.perfil}</strong> {u.email}
              </button>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
