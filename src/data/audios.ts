import { AudioItem } from '../types';

export const AUDIO_LIST: AudioItem[] = [
  {
    id: 'silencio',
    title: 'Silêncio',
    filename: 'silencio.mp3',
    category: 'geral',
    description: 'Solicitação padrão de silêncio nas dependências.',
    speechText: 'Atenção. Pedimos silêncio nas dependências do hospital, por favor.',
    color: 'emerald'
  },
  {
    id: 'campainha',
    title: 'Campainha',
    filename: 'campainha.mp3',
    category: 'geral',
    description: 'Chime de atenção clássico de duas notas.',
    speechText: '', // No TTS for campainha itself of text unless chime is played
    color: 'blue'
  },
  {
    id: 'bemvindo',
    title: 'Bem-vindo ao HMMB',
    filename: 'bemvindo.mp3',
    category: 'geral',
    description: 'Boas-vindas ao Hospital Municipal.',
    speechText: 'Sejam muito bem-vindos ao Hospital Municipal Dr. Waldemar Tebaldi.',
    color: 'blue'
  },
  {
    id: 'bdia',
    title: 'Bom dia!',
    filename: 'bdia.mp3',
    category: 'geral',
    description: 'Saudação matinal padrão do hospital.',
    speechText: 'Bom dia. Desejamos a todos um excelente dia.',
    color: 'blue'
  },
  {
    id: 'mensagem',
    title: 'Mensagem de Bom dia!',
    filename: 'mensagem.mp3',
    category: 'geral',
    description: 'Mensagem motivacional de bom dia completa.',
    speechText: 'A equipe do hospital deseja a todos os pacientes, visitantes e colaboradores um excelente dia com muita saúde, paz e bem-estar.',
    color: 'blue'
  },
  {
    id: 'mascara',
    title: 'Uso de Máscara Obrigatório',
    filename: 'mascara.mp3',
    category: 'alerta',
    description: 'Reforço sobre a obrigatoriedade da proteção facial.',
    speechText: 'Atenção: o uso de máscara facial protetora é obrigatório em todas as alas do hospital.',
    color: 'amber'
  },
  {
    id: 'atencao',
    title: 'Retirar Carro',
    filename: 'atencao.mp3',
    category: 'urgencia',
    description: 'Alerta rápido para liberação de estacionamento ou acessos.',
    speechText: 'Atenção: solicita-se ao proprietário do veículo estacionado em local proibido a retirada imediata do seu veículo.',
    color: 'amber'
  },
  {
    id: 'traga',
    title: 'Traga sua Máscara',
    filename: 'traga.mp3',
    category: 'alerta',
    description: 'Lembrete preventivo sobre trazer dispositivo pessoal.',
    speechText: 'Atenção: ao vir ao hospital, traga sua máscara. Proteja a si mesmo e aos outros.',
    color: 'amber'
  },
  {
    id: 'corredor',
    title: 'Não Ficar no Corredor',
    filename: 'corredor.mp3',
    category: 'alerta',
    description: 'Aviso para desobstrução de áreas de circulação crítica.',
    speechText: 'Pedimos encarecidamente que pacientes e acompanhantes não permaneçam nos corredores. Por favor, utilizem as salas de espera dedicadas.',
    color: 'amber'
  },
  {
    id: 'veiculo',
    title: 'Remover Veículo na Emergência',
    filename: 'veiculo.mp3',
    category: 'urgencia',
    description: 'Alerta urgente de obstrução da rampa de ambulâncias.',
    speechText: 'Atenção urgente: solicitamos a remoção imediata do veículo parado na rampa de acesso à Emergência.',
    color: 'rose'
  },
  {
    id: 'enfermeira_triagem',
    title: 'Enfermeira na Triagem',
    filename: 'enfermeira_triagem.mp3',
    category: 'equipe',
    description: 'Chamado urgente para profissional comparecer à sala de triagem.',
    speechText: 'Atenção: Enfermeira comparecer imediatamente à sala de triagem.',
    color: 'indigo'
  },
  {
    id: 'medico',
    title: 'Médico no Consultório PS',
    filename: 'medico.mp3',
    category: 'equipe',
    description: 'Chamado urgente de médico ao pronto-socorro.',
    speechText: 'Atenção equipe médica: médico comparecer ao consultório do Pronto Socorro com urgência.',
    color: 'indigo'
  },
  {
    id: 'medicacao',
    title: 'Pacientes da Medicação',
    filename: 'medicacao.mp3',
    category: 'pacientes',
    description: 'Aviso aos que aguardam administração de medicamentos.',
    speechText: 'Chamado aos pacientes que aguardam a medicação: por favor, fiquem atentos ou aproximem-se da sala de aplicação.',
    color: 'teal'
  },
  {
    id: 'acompanhante',
    title: 'Acompanhante Sala Medicação',
    filename: 'acompanhante.mp3',
    category: 'pacientes',
    description: 'Orientações aos acompanhantes no setor de medicamentos.',
    speechText: 'Acompanhantes da sala de medicação, por favor, compareçam para orientações ou acompanhamento do paciente.',
    color: 'teal'
  },
  {
    id: 'prevenir',
    title: 'Prevenção Coronavírus',
    filename: 'prevenir.mp3',
    category: 'alerta',
    description: 'Mensagem informativa sobre higienização e prevenção.',
    speechText: 'Atenção: previna-se contra o Coronavírus. Lave bem as mãos com água e sabão ou use álcool em gel, evite tocar o rosto e use máscara.',
    color: 'emerald'
  },
  {
    id: 'samu',
    title: 'Ambulância do SAMU',
    filename: 'samu.mp3',
    category: 'equipe',
    description: 'Aviso prévio de chegada crítica de socorro móvel.',
    speechText: 'Atenção equipe de emergência: chegada iminente da ambulância do SAMU.',
    color: 'rose'
  }
];
