import type {
  ContentLocale,
  ProjectItem,
  ProjectStep,
  ProjectTranslation,
} from '../data/formtectureData.ts';
import type { Language } from './LanguageContext.tsx';

export interface LocalizedProjectContent {
  title?: string;
  categoryLine: string;
  medium: string;
  context: string;
  lead: string;
  steps: [ProjectStep, ProjectStep, ProjectStep];
}

export const PT_PROJECTS: Record<string, LocalizedProjectContent> = {
  livros: {
    title: 'Livros',
    categoryLine: 'ESCULTURA · CARVALHO TALHADO & INSTALAÇÃO',
    medium: 'Madeira de carvalho maciça',
    context: 'Galeria / Instalação · 2021',
    lead: 'Volumes em madeira de carvalho onde toros e pranchas assumem a forma arcaica de códices e volumes abertos ou fechados em diálogo silencioso com o espaço.',
    steps: [
      {
        label: 'Matéria',
        text: 'Troncos e blocos maciços de carvalho marcados pelo veio natural, fendas radiais e cortes precisos que expõem a densidade temporal da madeira.',
      },
      {
        label: 'Forma',
        text: 'Pares verticais e livros abertos no chão articulam peso, pausa e geometria mínima sem recorrer a ornamento superficial.',
      },
      {
        label: 'Contexto',
        text: 'Desenvolvida em Sintra em 2021 e documentada na monografia obra (1986–2021), transformando o arquivo escultórico em biblioteca silenciosa de matéria.',
      },
    ],
  },
  'abrigo-i-ii': {
    title: 'Abrigo I e II',
    categoryLine: 'INSTALAÇÃO · PEDRA & CARVALHO',
    medium: 'Granito trabalhado e vigas de carvalho',
    context: 'Centro Cultural de Cascais · 2019',
    lead: 'Duas estruturas dolménicas em pedra e carvalho que confrontam o peso tectónico com a escala humana do refúgio e da passagem.',
    steps: [
      {
        label: 'Matéria',
        text: 'Lajes brutas de granito repousam por gravidade direta sobre vigas escuras de carvalho e esteios verticais de pedra aparelhada.',
      },
      {
        label: 'Forma',
        text: 'Geometria arcaica de cobertura plana e duas águas, evocando arquiteturas megalíticas e construções rurais elementares.',
      },
      {
        label: 'Contexto',
        text: 'Apresentada em espaço museológico como núcleo central da investigação sobre lugar, abrigo e memória territorial.',
      },
    ],
  },
  'o-bosque-trindade': {
    title: 'O Bosque (Trindade)',
    categoryLine: 'INSTALAÇÃO ESPACIAL · COLUNAS EM CARVALHO',
    medium: 'Conjunto de pilares em madeira de carvalho',
    context: 'Porto / Sintra · 2019',
    lead: 'Floresta arquitetónica de pilares verticais em carvalho talhado que transforma a sala de exposição num território percetivo de ritmo, sombra e intervalo.',
    steps: [
      {
        label: 'Matéria',
        text: 'Colunas maciças de carvalho com incisões lineares, ranhuras rítmicas e fendas abertas à superfície sem dissimulação.',
      },
      {
        label: 'Forma',
        text: 'Alinhamentos espaçados estabelecem corredores visuais que respondem ao deslocamento do corpo pelo interior do conjunto.',
      },
      {
        label: 'Contexto',
        text: 'Obra seminal de 2019 que amplia o vocabulário da escultura individual para uma arquitetura rítmica da paisagem interior.',
      },
    ],
  },
  'trilogia-carvalho': {
    title: 'Trilogia Carvalho',
    categoryLine: 'ESCULTURA · CONJUNTO EXTERIOR EM TRÊS ELEMENTOS',
    medium: 'Três troncos de carvalho talhados',
    context: 'Sintra · 2018',
    lead: 'Três troncos monumentais de carvalho talhados e inscritos que permanecem em diálogo triangular aberto entre claustro, jardim e serra de Sintra.',
    steps: [
      {
        label: 'Matéria',
        text: 'Carvalho português denso tratado ao ar livre para conservar a rugosidade da casca desbastada e as fendas naturais da secagem.',
      },
      {
        label: 'Forma',
        text: 'Cortes transversais, torções e entalhes geométricos conferem a cada tronco uma presença figurativa e estrutural distinta.',
      },
      {
        label: 'Contexto',
        text: 'Instalada em pátios históricos de pedra em Portugal, estabelecendo relação direta com a paisagem atlântica de Sintra.',
      },
    ],
  },
  'habitat-radialsystem': {
    title: 'Habitat (Radialsystem V)',
    categoryLine: 'INSTALAÇÃO & PERFORMANCE · MADEIRA & SOM',
    medium: 'Estrutura modular em madeira, coreografia e som',
    context: 'Radialsystem V, Berlim · 2010',
    lead: 'Coprodução interdisciplinar com o coletivo de dança LaborGras em Berlim, unindo treliça espacial em madeira, movimento coreográfico e paisagem sonora.',
    steps: [
      {
        label: 'Matéria',
        text: 'Pranchas e pórticos triangulados em madeira formam um terreno habitável de rampas, limiares e cavidades acústicas.',
      },
      {
        label: 'Forma',
        text: 'Arquitetura performativa onde cada viga sustenta simultaneamente a tensão estrutural da sala e a trajetória dos intérpretes.',
      },
      {
        label: 'Contexto',
        text: 'Realizada em 2010 no Radialsystem V com apoio do Hauptstadtkulturfonds Berlin em colaboração estreita com LaborGras.',
      },
    ],
  },
  'portal-dolmen': {
    title: 'Limiar Dólmen',
    categoryLine: 'ESCULTURA · MONÓLITO EM PEDRA & CARVALHO',
    medium: 'Granito e viga superior em carvalho',
    context: 'Sintra / Cascais · 2020',
    lead: 'Portal vertical de grande altura onde dois esteios de granito e uma viga de carvalho definem uma passagem silenciosa entre peso e vazio.',
    steps: [
      {
        label: 'Matéria',
        text: 'Contraste direto entre granito cinzento partido à cunha e carvalho enegrecido marcado a enxó e incisão axial.',
      },
      {
        label: 'Forma',
        text: 'Sistema trilítico depurado reduzido à tensão vertical, à horizontalidade da verga e à abertura central de luz.',
      },
      {
        label: 'Contexto',
        text: 'Integra o ciclo de estudos sobre geometria megalítica e presença simbólica apresentados em Cascais e Sintra.',
      },
    ],
  },
  'stepped-granite-study': {
    title: 'Monólito Escalonado',
    categoryLine: 'ESCULTURA · GRANITO COM RELEVO GEOMÉTRICO',
    medium: 'Granito talhado e bujardado',
    context: 'Sintra · 2017',
    lead: 'Bloco maciço de granito rasgado por cortes ortogonais e degraus negativos que modulam a sombra solar ao longo do dia.',
    steps: [
      {
        label: 'Matéria',
        text: 'Granito compacto de grão fechado onde coexistem faces serradas de precisão e superfícies brutas de pedreira.',
      },
      {
        label: 'Forma',
        text: 'Subtrações ortogonais transformam a massa cúbica numa pequena cidadela de planos recuados e arestas nítidas.',
      },
      {
        label: 'Contexto',
        text: 'Estudo escultórico produzido no atelier de Sintra dentro da linha de investigação entre massa mineral e arquitetura.',
      },
    ],
  },
  'twin-basalt-threshold': {
    title: 'Fenda em Basalto',
    categoryLine: 'ESCULTURA · DOIS BLOCOS DE PEDRA ESCURA',
    medium: 'Basalto / Granito escuro aparelhado',
    context: 'Colares, Sintra · 2016',
    lead: 'Dois monólitos escuros de proporção estrita justapostos por uma fenda cruciforme de luz que mede o espaço intermédio.',
    steps: [
      {
        label: 'Matéria',
        text: 'Pedra escura de elevada densidade trabalhada com faces planas finamente desbastadas e arestas ligeiramente chanfradas.',
      },
      {
        label: 'Forma',
        text: 'O intervalo milimétrico entre os dois blocos atua como linha ativa de desenho no interior do volume conjunto.',
      },
      {
        label: 'Contexto',
        text: 'Obra representativa da vertente minimalista de Volker Schnüttgen na série de monólitos de Sintra.',
      },
    ],
  },
  'interlocking-limestone': {
    title: 'Encaixe em Calcário',
    categoryLine: 'ESCULTURA · VOLUMES DE PEDRA ARTICULADOS',
    medium: 'Pedra calcária clara talhada',
    context: 'Pero Pinheiro, Sintra · 2015',
    lead: 'Blocos de pedra clara imbricados sem argamassa nem fixações ocultas, sustentados exclusivamente pelo corte geométrico do seu encaixe.',
    steps: [
      {
        label: 'Matéria',
        text: 'Calcário claro de grão fino da região saloia trabalhado com contrastes entre acabamento acetinado e talhe direto.',
      },
      {
        label: 'Forma',
        text: 'Volumes cruzados constroem uma câmara visual contida e equilibrada por gravidade pura.',
      },
      {
        label: 'Contexto',
        text: 'Desenvolvida em diálogo com as pedreiras e oficinas tradicionais de cantaria dos arredores de Sintra.',
      },
    ],
  },
  'folded-steel-horizon': {
    title: 'Horizonte Dobrado',
    categoryLine: 'ESCULTURA · AÇO INOXIDÁVEL EM ESPAÇO ABERTO',
    medium: 'Chapa de aço inoxidável escovado e dobrado',
    context: 'Espaço Público / Alemanha & Portugal · 2018',
    lead: 'Planos dobrados de aço inoxidável escovado que captam a luz ambiente e recortam o horizonte através de superfícies tensas.',
    steps: [
      {
        label: 'Matéria',
        text: 'Chapa espessa de aço inoxidável com acabamento escovado direcional que reflete suavemente o céu e o solo.',
      },
      {
        label: 'Forma',
        text: 'Dobragem contínua de um plano laminar em dois vetores ascendentes equilibrados sem base suplementar.',
      },
      {
        label: 'Contexto',
        text: 'Projetada para implantação exterior em espaço aberto, contrapondo leveza de aresta à resistência do metal.',
      },
    ],
  },
  'angular-stainless-study': {
    title: 'Estudo em Aço Angular',
    categoryLine: 'ESCULTURA · LÂMINAS METÁLICAS ARTICULADAS',
    medium: 'Aço inoxidável dobrado',
    context: 'Berlim / Sintra · 2016',
    lead: 'Composição exterior em lâminas angulares de aço onde diagonais fechadas e sombras interiores geram tensão arquitetónica.',
    steps: [
      {
        label: 'Matéria',
        text: 'Aço inoxidável tratado mecanicamente para atenuar reflexos espelhados e realçar cada vinco estrutural.',
      },
      {
        label: 'Forma',
        text: 'Encontros em diedro formam um invólucro aberto cujo aspeto se transforma radicalmente a cada passo do observador.',
      },
      {
        label: 'Contexto',
        text: 'Integra a pesquisa contínua em aço entre construções exteriores na Alemanha e estudos em Portugal.',
      },
    ],
  },
  'split-oak-plinth': {
    title: 'Toro em Carvalho & Plinto',
    categoryLine: 'ESCULTURA · MADEIRA DE CARVALHO TALHADA',
    medium: 'Carvalho maciço sobre plinto quadrado',
    context: 'Sintra · 2017',
    lead: 'Tronco de carvalho denso fendido por linhas de cisão longitudinais e pousado em equilíbrio sobre um plinto bipartido da mesma madeira.',
    steps: [
      {
        label: 'Matéria',
        text: 'Carvalho maciço seco ao natural onde cada corte acompanha as tensões internas e anéis de crescimento da árvore.',
      },
      {
        label: 'Forma',
        text: 'Diálogo imediato entre a massa orgânica do toro horizontal e a geometria ortogonal cortada do seu apoio.',
      },
      {
        label: 'Contexto',
        text: 'Referência da secção de Prática em Sintra, sintetizando gravura, incisão e volume escultórico numa peça única.',
      },
    ],
  },
  'fluted-oak-column': {
    title: 'Estela Canelada',
    categoryLine: 'ESCULTURA · MONÓLITO EM CARVALHO',
    medium: 'Carvalho talhado à goiva e enxó',
    context: 'Sintra / Bremen · 2014',
    lead: 'Volume vertical em carvalho sulcado por caneluras rítmicas e atravessado por uma fenda luminosa central.',
    steps: [
      {
        label: 'Matéria',
        text: 'Secção inteira de tronco de carvalho escuro trabalhada manualmente com sulcos verticais de ritmo cadenciado.',
      },
      {
        label: 'Forma',
        text: 'Silhueta estelar partida ao centro por uma abertura vertical que incorpora o fundo arquitetónico na escultura.',
      },
      {
        label: 'Contexto',
        text: 'Exibida em mostras monográficas como ponte formal entre os primeiros trabalhos de gravura em Bremen e a escultura em Portugal.',
      },
    ],
  },
  'studio-maquettes-series': {
    title: 'Maquetes de Estúdio (Sintra)',
    categoryLine: 'SÉRIE · ESTUDOS EM PEDRA & CARVALHO',
    medium: 'Pedra, madeira de carvalho e estudos de escala',
    context: 'Estúdio de Sintra · 2013',
    lead: 'Família de pequenos modelos e signos tridimensionais reunidos sobre a mesa de trabalho de Sintra para ensaiar proporção, encaixe e ritmo.',
    steps: [
      {
        label: 'Matéria',
        text: 'Fragmentos ensaiados em granito, calcário e carvalho diretamente com as mesmas ferramentas usadas na grande escala.',
      },
      {
        label: 'Forma',
        text: 'Arqueologia íntima de arcos, cubos, torres e figuras estilizadas alinhadas em sequência comparativa.',
      },
      {
        label: 'Contexto',
        text: 'Núcleo vivo do arquivo do atelier em Sintra, matriz concetual das obras monumentais e instalações públicas.',
      },
    ],
  },
  'window-threshold-berlin': {
    title: 'Abertura & Limiar (LaborGras)',
    categoryLine: 'MEDIA / INSTALAÇÃO · ESCULTURA & CORPO',
    medium: 'Moldura monumental em carvalho e performance ao vivo',
    context: 'Berlim · 2011',
    lead: 'Abertura recortada diretamente num maciço bloco de carvalho através da qual os corpos em movimento se revelam como imagem viva.',
    steps: [
      {
        label: 'Matéria',
        text: 'Carvalho escavado de espessura profunda com marcas radiais de motosserra e ferramenta manual preservadas no rebordo.',
      },
      {
        label: 'Forma',
        text: 'O enquadramento escultórico atua simultaneamente como janela arquitetónica, ecrã ótico e passagem espacial.',
      },
      {
        label: 'Contexto',
        text: 'Desdobramento performativo nascido da colaboração com o grupo LaborGras entre escultura estática e presença cénica.',
      },
    ],
  },
  'calouste-gulbenkian-study': {
    title: 'Estudo Espacial Berlim',
    categoryLine: 'MEDIA / INSTALAÇÃO · SOM & OBJETO',
    medium: 'Instalação espacial interativa e registo sonoro',
    context: 'Bolsa Fundação Calouste Gulbenkian, Berlim · 2004',
    lead: 'Investigação de novos media desenvolvida em Berlim cruzando presença escultórica, captação acústica e reação espacial do visitante.',
    steps: [
      {
        label: 'Matéria',
        text: 'Elementos de madeira estrutural integrados com sensores espaciais e fontes sonoras discretas na arquitetura da sala.',
      },
      {
        label: 'Forma',
        text: 'Ambiente imersivo onde cada deslocação do observador altera a perceção entre silêncio, ressonância e volume.',
      },
      {
        label: 'Contexto',
        text: 'Realizada durante a bolsa da Fundação Calouste Gulbenkian em Berlim (2004), antecedendo o Mestrado em Arte Multimédia na FBAUP (2008).',
      },
    ],
  },
  'der-steinsetzer': {
    title: 'Der Steinsetzer',
    categoryLine: 'OBRA INICIAL · ESCULTURA EM PEDRA',
    medium: 'Pedra natural talhada',
    context: 'Alemanha · 1989',
    lead: 'Obra inicial de referência do período alemão que antecipa a relação rigorosa entre peso mineral, ritmo geométrico e marcação do lugar.',
    steps: [
      {
        label: 'Matéria',
        text: 'Pedra maciça trabalhada com ferramentas manuais de cantaria e foco na densidade elementar do bloco.',
      },
      {
        label: 'Forma',
        text: 'Posição assente e austera que transforma o ato físico de pousar a pedra em afirmação concetual duradoura.',
      },
      {
        label: 'Contexto',
        text: 'Executada em 1989 na Alemanha após a formação na Universidade das Artes de Bremen, antes da mudança para Sintra em 1993.',
      },
    ],
  },
};

export const DE_PROJECTS: Record<string, LocalizedProjectContent> = {
  livros: {
    title: 'Livros',
    categoryLine: 'SKULPTUR · GESCHNITZTE EICHE & INSTALLATION',
    medium: 'Massives Eichenholz',
    context: 'Galerie / Installation · 2021',
    lead: 'Skulpturale Eichenvolumen, in denen Stämme und Bohlen als geschlossene und geöffnete Bücher in einen stillen Dialog mit dem Raum treten.',
    steps: [
      {
        label: 'Material',
        text: 'Massive Eichenstämme mit natürlicher Maserung, radialen Trocknungsrissen und präzisen Sägeschnitten.',
      },
      {
        label: 'Form',
        text: 'Aufrechte Blöcke und aufgeschlagene Bodenformen verbinden Schwere, Pause und reduzierte archaische Geometrie.',
      },
      {
        label: 'Kontext',
        text: '2021 in Sintra entstanden und in der Monografie obra (1986–2021) dokumentiert als stumme Bibliothek aus Materie.',
      },
    ],
  },
  'abrigo-i-ii': {
    title: 'Abrigo I e II',
    categoryLine: 'INSTALLATION · STEIN & EICHE',
    medium: 'Behauener Granit und Eichenbalken',
    context: 'Centro Cultural de Cascais · 2019',
    lead: 'Zwei Dolmen-Konstruktionen aus Granit und Eichenholz, die tektonische Masse mit der menschlichen Dimension von Schutz und Passage verbinden.',
    steps: [
      {
        label: 'Material',
        text: 'Grobe Granitplatten ruhen allein durch Schwerkraft auf dunklen Eichenbalken und aufrechten Steinpfeilern.',
      },
      {
        label: 'Form',
        text: 'Archaische Geometrien aus Flach- und Satteldach verweisen auf megalithische Bauten und elementare Behausungen.',
      },
      {
        label: 'Kontext',
        text: 'Schlüsselinstallation zur Erforschung von Ort, Schutzraum und territorialer Erinnerung in Portugal.',
      },
    ],
  },
  'o-bosque-trindade': {
    title: 'O Bosque (Trindade)',
    categoryLine: 'RAUMINSTALLATION · EICHENSÄULEN',
    medium: 'Ensemble vertikaler Eichenstelen',
    context: 'Porto / Sintra · 2019',
    lead: 'Begehbarer Wald aus vertikalen, eingeschnittenen Eichensäulen, der den Ausstellungsraum durch Rhythmus, Schatten und Zwischenraum gliedert.',
    steps: [
      {
        label: 'Material',
        text: 'Massive Eichenbalken mit linearen Einschnitten, rhythmischen Kerben und naturbelassenen Spannungsrissen.',
      },
      {
        label: 'Form',
        text: 'Gestaffelte Achsen erzeugen Sichtkorridore, die sich mit jedem Schritt des Betrachters neu ordnen.',
      },
      {
        label: 'Kontext',
        text: 'Wegweisende Rauminstallation von 2019 zwischen skulpturaler Strenge und architektonischem Territorium.',
      },
    ],
  },
  'trilogia-carvalho': {
    title: 'Trilogia Carvalho',
    categoryLine: 'SKULPTUR · DREITEILIGES AUSSENENSEMBLE',
    medium: 'Drei geschnitzte Eichenstämme',
    context: 'Sintra · 2018',
    lead: 'Drei monumentale, eingekerbte Eichenstämme im offenen Dreieck zwischen Klosterhof, Mauerwerk und der Berglandschaft von Sintra.',
    steps: [
      {
        label: 'Material',
        text: 'Dichtes portugiesisches Eichenholz, belassen für die Wechselwirkung mit atlantischer Feuchtigkeit und Licht.',
      },
      {
        label: 'Form',
        text: 'Querschnitte, Torsionen und tiefe Einschnitte verleihen jedem Stamm eine eigenständige körperhafte Präsenz.',
      },
      {
        label: 'Kontext',
        text: 'Installiert in historischen Steinhöfen in Sintra als Dialog zwischen gewachsenem Stamm und Architektur.',
      },
    ],
  },
  'habitat-radialsystem': {
    title: 'Habitat (Radialsystem V)',
    categoryLine: 'INSTALLATION & PERFORMANCE · HOLZ & KLANG',
    medium: 'Modulare Holzstruktur, Tanz und Klangraum',
    context: 'Radialsystem V, Berlin · 2010',
    lead: 'Interdisziplinäre Koproduktion mit dem Tanzkollektiv LaborGras im Berliner Radialsystem V zwischen begehbarem Holztragwerk, Choreografie und Klang.',
    steps: [
      {
        label: 'Material',
        text: 'Triangulierte Holzbohlen und Rahmen bilden eine begehbare Topografie aus Rampen, Schwellen und Nischen.',
      },
      {
        label: 'Form',
        text: 'Performative Raumskulptur, die statische Spannung und choreografische Bewegung unmittelbar miteinander verschränkt.',
      },
      {
        label: 'Kontext',
        text: '2010 im Radialsystem V Berlin mit Unterstützung des Hauptstadtkulturfonds Berlin realisiert.',
      },
    ],
  },
  'portal-dolmen': {
    title: 'Dolmen-Schwelle',
    categoryLine: 'SKULPTUR · STEIN- UND EICHENMONOLITH',
    medium: 'Granit und geschwärzter Eichensturz',
    context: 'Sintra / Cascais · 2020',
    lead: 'Vertikales Portal aus zwei Granitstelen und einem massiven Eichensturz, das eine stille Schwelle zwischen Masse und Lichtraum setzt.',
    steps: [
      {
        label: 'Material',
        text: 'Direkter Kontrast zwischen gespaltenem grauem Granit und tief eingekerbtem, dunklem Eichenholz.',
      },
      {
        label: 'Form',
        text: 'Reduziertes Trilithensystem auf das Wesentliche von Vertikale, Lastabtrag und zentralem Durchblick zurückgeführt.',
      },
      {
        label: 'Kontext',
        text: 'Teil der Werkreihe über megalithische Geometrie und symbolische Raumsetzung in Sintra und Cascais.',
      },
    ],
  },
  'stepped-granite-study': {
    title: 'Gestufter Granitmonolith',
    categoryLine: 'SKULPTUR · GRANIT MIT GEOMETRISCHEM RELIEF',
    medium: 'Behauener und gesägter Granit',
    context: 'Sintra · 2017',
    lead: 'Kompakter Granitblock mit präzisen orthogonalen Einschnitten und Rücksprüngen, die das Tageslicht architektonisch brechen.',
    steps: [
      {
        label: 'Material',
        text: 'Dichter Naturgranit mit Kontrasten zwischen scharf gesägten Ebenen und bruchroher Oberfläche.',
      },
      {
        label: 'Form',
        text: 'Orthogonale Subtraktionen verwandeln den Block in ein abgestuftes Relief aus Licht- und Schattenkanten.',
      },
      {
        label: 'Kontext',
        text: 'Im Atelier in Sintra im Rahmen der Auseinandersetzung mit mineralischer Masse und Maßstab entstanden.',
      },
    ],
  },
  'twin-basalt-threshold': {
    title: 'Basalt-Zäsur',
    categoryLine: 'SKULPTUR · ZWEITEILIGER STEINMONOLITH',
    medium: 'Behauener dunkler Basalt / Granit',
    context: 'Colares, Sintra · 2016',
    lead: 'Zwei eng gefügte dunkle Monolithe, getrennt durch einen schmalen kreuzförmigen Lichtspalt, der den Zwischenraum aktiviert.',
    steps: [
      {
        label: 'Material',
        text: 'Schwerer dunkler Hartstein mit ruhig bearbeiteten Flächen und präzise gefasten Kanten.',
      },
      {
        label: 'Form',
        text: 'Der kontrollierte Zwischenraum wirkt als aktive räumliche Linie innerhalb der geschlossenen Gesamtform.',
      },
      {
        label: 'Kontext',
        text: 'Zentrale Arbeit der reduzierten Monolith-Serie aus dem Atelier in Sintra.',
      },
    ],
  },
  'interlocking-limestone': {
    title: 'Kalkstein-Fügung',
    categoryLine: 'SKULPTUR · VERZAHNTE STEINVOLUMEN',
    medium: 'Heller behauener Kalkstein',
    context: 'Pero Pinheiro, Sintra · 2015',
    lead: 'Mörtellos verzahnte Kalksteinblöcke, deren Gleichgewicht allein auf präziser Steinschnittgeometrie beruht.',
    steps: [
      {
        label: 'Material',
        text: 'Heller regionaler Kalkstein im Wechselspiel zwischen geschliffener Ruhe und sichtbarer Werkzeugspur.',
      },
      {
        label: 'Form',
        text: 'Überkreuzte Volumen formen eine geborgene innere Kammer aus reinem Eigengewicht.',
      },
      {
        label: 'Kontext',
        text: 'Entstanden im Austausch mit den traditionellen Steinbrüchen und Werkstätten rund um Sintra.',
      },
    ],
  },
  'folded-steel-horizon': {
    title: 'Gefalteter Horizont',
    categoryLine: 'SKULPTUR · EDELSTAHL IM FREIRAUM',
    medium: 'Gebürstetes und gefaltetes Edelstahlblech',
    context: 'Öffentlicher Raum / Deutschland & Portugal · 2018',
    lead: 'Gefaltete Edelstahlflächen, die das Umgebungslicht auffangen und den offenen Landschaftsraum durch gespannte Linien teilen.',
    steps: [
      {
        label: 'Material',
        text: 'Starkes Edelstahlblech mit gerichteter Bürstung für eine ruhige, nicht spiegelnde Lichtbrechung.',
      },
      {
        label: 'Form',
        text: 'Kontinuierliche Faltung einer Ebene in zwei aufstrebende Winkel ohne zusätzlichen Sockel.',
      },
      {
        label: 'Kontext',
        text: 'Konzipiert für den Außenraum im Kontrast zwischen präziser Kante und landschaftlicher Weite.',
      },
    ],
  },
  'angular-stainless-study': {
    title: 'Winkelstudie in Stahl',
    categoryLine: 'SKULPTUR · GEFALTETE METALLFLÄCHEN',
    medium: 'Gefalteter Edelstahl',
    context: 'Berlin / Sintra · 2016',
    lead: 'Außenraumskulptur aus gewinkelten Stahlflächen, deren innere Schattenzonen bei jeder Umrundung neue Ansichten eröffnen.',
    steps: [
      {
        label: 'Material',
        text: 'Oberflächenbehandelter Edelstahl mit feiner linearer Textur entlang der Biegeachsen.',
      },
      {
        label: 'Form',
        text: 'Geschlossene Diagonalen öffnen sich zum Raum und bilden ein skulpturales Gefäß aus Licht.',
      },
      {
        label: 'Kontext',
        text: 'Teil der Werkreihe in Stahl zwischen Projekten in Deutschland und Portugal.',
      },
    ],
  },
  'split-oak-plinth': {
    title: 'Eichenstamm auf geteiltem Sockel',
    categoryLine: 'SKULPTUR · GESCHNITZTES EICHENHOLZ',
    medium: 'Massive Eiche auf geteiltem Holzsockel',
    context: 'Sintra · 2017',
    lead: 'Schwerer, längs gespaltener Eichenstamm im Gleichgewicht auf einem orthogonal geteilten Sockel aus demselben Holz.',
    steps: [
      {
        label: 'Material',
        text: 'Naturgetrocknete Eiche mit tiefen handgeführten Kerben entlang der gewachsenen Faser.',
      },
      {
        label: 'Form',
        text: 'Spannungsreicher Kontrast zwischen organischer Rundung des Stammes und geometrischer Teilung des Sockels.',
      },
      {
        label: 'Kontext',
        text: 'Schlüsselarbeit der Werkstattpraxis in Sintra an der Schnittstelle von Gravur und Vollplastik.',
      },
    ],
  },
  'fluted-oak-column': {
    title: 'Kannelierte Eichenstele',
    categoryLine: 'SKULPTUR · MONOLITH IN EICHE',
    medium: 'Mit Dechsel und Hohleisen bearbeitete Eiche',
    context: 'Sintra / Bremen · 2014',
    lead: 'Vertikaler Eichenmonolith, durchzogen von rhythmischen Kanneluren und einem zentralen Lichtdurchbruch.',
    steps: [
      {
        label: 'Material',
        text: 'Ganzer Querschnitt eines dunklen Eichenstammes mit präzisen vertikalen Meißelbahnen.',
      },
      {
        label: 'Form',
        text: 'Stelenhafte Silhouette, deren mittige Öffnung den umgebenden Raum in die Skulptur einschließt.',
      },
      {
        label: 'Kontext',
        text: 'Verbindet die frühe grafische Disziplin aus Bremen mit dem skulpturalen Werk in Portugal.',
      },
    ],
  },
  'studio-maquettes-series': {
    title: 'Ateliermodelle (Sintra)',
    categoryLine: 'SERIE · STUDIEN IN STEIN & EICHE',
    medium: 'Stein, Eichenholz und Maßstabsstudien',
    context: 'Atelier Sintra · 2013',
    lead: 'Auf der Werkbank in Sintra versammelte Kleinplastiken und räumliche Zeichen zur Erprobung von Proportion, Gleichgewicht und Fügung.',
    steps: [
      {
        label: 'Material',
        text: 'Direkte Studien in Granit, Kalkstein und Eiche mit den gleichen Werkzeugen wie in der Großform.',
      },
      {
        label: 'Form',
        text: 'Verdichtete Formenfolge aus Bögen, Kuben, Türmen und archaischen Figuren.',
      },
      {
        label: 'Kontext',
        text: 'Lebendiges Archiv des Ateliers in Sintra als Ausgangspunkt monumentaler Raumprojekte.',
      },
    ],
  },
  'window-threshold-berlin': {
    title: 'Öffnung & Schwelle (LaborGras)',
    categoryLine: 'MEDIEN / INSTALLATION · SKULPTUR & KÖRPER',
    medium: 'Monumentaler Eichenrahmen und Live-Performance',
    context: 'Berlin · 2011',
    lead: 'Ein direkt in einen massiven Eichenblock geschnittener Durchblick, in dem sich Tanz und Bewegung wie ein lebendiges Bild einschreiben.',
    steps: [
      {
        label: 'Material',
        text: 'Tief ausgearbeiteter Eichenblock mit sichtbaren Säge- und Meißelspuren an den Laibungen.',
      },
      {
        label: 'Form',
        text: 'Der hölzerne Ausschnitt wirkt zugleich als architektonisches Fenster, optischer Rahmen und Bühne.',
      },
      {
        label: 'Kontext',
        text: 'Entstanden im Austausch mit LaborGras an der Grenze zwischen Skulptur und Bühnenpräsenz.',
      },
    ],
  },
  'calouste-gulbenkian-study': {
    title: 'Raum- und Klangstudie Berlin',
    categoryLine: 'MEDIEN / INSTALLATION · KLANG & OBJEKT',
    medium: 'Interaktive Rauminstallation und Klangarchitektur',
    context: 'Stipendium Stiftung Calouste Gulbenkian, Berlin · 2004',
    lead: 'Medienkünstlerische Untersuchung in Berlin zwischen skulpturaler Holzstruktur, akustischer Wahrnehmung und Bewegung im Raum.',
    steps: [
      {
        label: 'Material',
        text: 'Tragende Holzelemente verbunden mit räumlicher Sensorik und dezent gesetzten Klangquellen.',
      },
      {
        label: 'Form',
        text: 'Zeitbasiertes Environment, in dem die Bewegung der Besucher Resonanz und Stille moduliert.',
      },
      {
        label: 'Kontext',
        text: 'Entwickelt während des Berliner Gulbenkian-Stipendiums 2004 im Vorfeld des FBAUP-Masters in Medienkunst.',
      },
    ],
  },
  'der-steinsetzer': {
    title: 'Der Steinsetzer',
    categoryLine: 'FRÜHWERK · STEINSKULPTUR',
    medium: 'Behauener Naturstein',
    context: 'Deutschland · 1989',
    lead: 'Schlüsselwerk der frühen deutschen Schaffensphase, das die Verbindung von mineralischer Schwere, geometrischer Setzung und Ortsbezug begründet.',
    steps: [
      {
        label: 'Material',
        text: 'Massiver Naturstein, handwerklich mit Spitzeisen und Klüpfel auf seine elementare Dichte reduziert.',
      },
      {
        label: 'Form',
        text: 'Gelagerte, ruhige Grundform, die das Setzen des Steins als dauerhaftes räumliches Zeichen begreift.',
      },
      {
        label: 'Kontext',
        text: '1989 nach dem Studium an der Hochschule für Künste Bremen entstanden, vor dem Umzug nach Sintra 1993.',
      },
    ],
  },
};

export function getSeedProjectTranslations(
  id: string,
): Partial<Record<ContentLocale, ProjectTranslation>> | undefined {
  const pt = PT_PROJECTS[id];
  const de = DE_PROJECTS[id];
  if (!pt && !de) return undefined;
  return {
    ...(pt ? { pt } : {}),
    ...(de ? { de } : {}),
  };
}

export function getLocalizedProject(
  project: ProjectItem,
  language: Language,
  _staticCodePurged = true,
): ProjectItem {
  if (language === 'en') return project;

  const dbLoc =
    language === 'pt' || language === 'de'
      ? project.translations?.[language]
      : undefined;

  const staticLoc =
    language === 'pt'
      ? PT_PROJECTS[project.id]
      : language === 'de'
        ? DE_PROJECTS[project.id]
        : undefined;

  const loc = dbLoc ?? staticLoc;
  if (!loc) {
    return project;
  }

  const pickField = (
    locValue: string | undefined,
    liveValue: string,
  ): string => {
    if (locValue && locValue.trim()) return locValue.trim();
    return liveValue;
  };

  const localizedSteps: [ProjectStep, ProjectStep, ProjectStep] = ([0, 1, 2] as const).map(
    (idx) => {
      const currentStep = project.steps?.[idx] ?? { label: '', text: '' };
      const locStep = loc.steps?.[idx];
      if (locStep && locStep.text && locStep.text.trim()) {
        return {
          label: locStep.label?.trim() || currentStep.label,
          text: locStep.text,
        };
      }
      return currentStep;
    },
  ) as [ProjectStep, ProjectStep, ProjectStep];

  return {
    ...project,
    title: pickField(loc.title, project.title),
    categoryLine: pickField(loc.categoryLine, project.categoryLine),
    medium: pickField(loc.medium, project.medium),
    context: pickField(loc.context, project.context),
    lead: pickField(loc.lead, project.lead),
    steps: localizedSteps,
  };
}
