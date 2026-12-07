"use strict";
/* ============================================================
   Ícones
   ============================================================ */
const IC = {
  home:'<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  talk:'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  book:'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M8 7h7"/>',
  cards:'<rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/>',
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z"/>',
  back:'<path d="M15 5l-7 7 7 7"/>',
  speaker:'<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/>',
  slow:'<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 10h3M17 14h3"/>',
  mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  send:'<path d="M4 12l16-8-6 16-3-6z"/>',
  camera:'<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  wave:'<path d="M3 12c2-3 4-3 6 0s4 3 6 0 4-3 6 0"/>',
  ear:'<path d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a3 3 0 0 1-5 2"/><path d="M10 9a2 2 0 0 1 4 0"/>',
  people:'<circle cx="8" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20c0-3.3 2.7-6 6-6s6 2.7 6 6M14 15c3.3 0 6 2 6 5"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  map:'<path d="M9 4l6 2 5-2v15l-5 2-6-2-5 2V6z"/><path d="M9 4v15M15 6v15"/>',
  play:'<path d="M7 5l12 7-12 7z"/>',
  stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  check:'<path d="M5 12l5 5 9-10"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  flame:'<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9z"/>',
  keyboard:'<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
  refresh:'<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  bolt:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  arrow:'<path d="M5 12h14M13 6l6 6-6 6"/>'
};
const ico = (n, cls='') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]||''}</svg>`;
const FLOW = {
  laminar:'<svg class="flow" viewBox="0 0 52 30" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 8h46M3 15h46M3 22h46"/></svg>',
  transicao:'<svg class="flow" viewBox="0 0 52 30" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 8h20c6 0 8-3 13-3s8 3 13 3M3 15h18c6 0 9 4 14 4s8-4 14-4M3 22h46"/></svg>',
  turbulento:'<svg class="flow" viewBox="0 0 52 30" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 9c5-6 9 6 14 0s9-6 14 0 9 6 14 0M3 21c5-6 9 6 14 0s9-6 14 0 9 6 14 0"/><circle cx="26" cy="15" r="3"/></svg>'
};
function gotaSVG(id='g'){
  return `<svg viewBox="0 0 120 130" aria-hidden="true">
  <defs><linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--water-hi)"/><stop offset="1" style="stop-color:var(--water)"/></linearGradient></defs>
  <path d="M60 28C60 28 22 60 22 86a38 38 0 0 0 76 0C98 60 60 28 60 28Z" fill="url(#${id}w)"/>
  <ellipse cx="41" cy="88" rx="5" ry="10" fill="#FFFFFF" opacity=".35"/>
  <path d="M33 49a27 23 0 0 1 54 0Z" fill="var(--hat)"/>
  <rect x="57" y="27" width="6" height="22" rx="3" fill="var(--hat-dk)" opacity=".55"/>
  <rect x="25" y="46" width="70" height="8" rx="4" fill="var(--hat-dk)"/>
  <g class="eyes"><ellipse cx="48" cy="80" rx="4.6" ry="5.6" fill="var(--face)"/><ellipse cx="72" cy="80" rx="4.6" ry="5.6" fill="var(--face)"/><circle cx="49.5" cy="78" r="1.4" fill="#FFFFFF"/><circle cx="73.5" cy="78" r="1.4" fill="#FFFFFF"/></g>
  <path class="mouth" d="M50 94q10 9 20 0" stroke="var(--face)" stroke-width="3.6" fill="none" stroke-linecap="round"/>
  </svg>`;
}

/* ============================================================
   Núcleo offline: 12 unidades de frases de alta frequência,
   pensadas para o trabalho e a vida do Jorge. Funciona sem IA.
   Formato: [inglês com ** na sílaba forte, leitura, português]
   ============================================================ */
const CORE = [
  {id:'u1', title:'Me apresentar', goal:'Dizer quem você é, o que faz e de onde é.', items:[
    ["Hi, I'm **Jor**ge.","rái, aim **JÓR**-ji.","Oi, eu sou o Jorge."],
    ["I'm a **ci**vil engi**neer**.","aim â **SÍ**-vil én-dji-**NÍR**.","Sou engenheiro civil."],
    ["I'm from Bra**zil**.","aim frâm brâ-**ZÍL**.","Sou do Brasil."],
    ["**Nice** to **meet** you.","**NÁIS** tu **MÍT** iú.","Prazer em conhecer você."],
    ["What's your **name**?","uóts iór **NÊIM**?","Qual é o seu nome?"],
    ["Where are you **from**?","uér ár iú **FRÓM**?","De onde você é?"],
    ["I work with **wa**ter and **sew**er **sys**tems.","ai uârk uid **UÓ**-târ énd **SÚ**-âr **SÍS**-tâmz.","Trabalho com sistemas de água e esgoto."],
    ["I'm **learn**ing **Eng**lish.","aim **LÂR**-ning **ÍN**-glish.","Estou aprendendo inglês."],
    ["**Sor**ry, my **Eng**lish is **ba**sic.","**SÓ**-ri, mai **ÍN**-glish iz **BÊI**-sik.","Desculpe, meu inglês é básico."],
    ["I live in **Bra**zil, in Es**pí**rito **San**to.","ai lív in brâ-**ZÍL**, in és-**PÍ**-ri-tu **SÃN**-tu.","Moro no Brasil, no Espírito Santo."]]},
  {id:'u2', title:'Não travar na conversa', goal:'Pedir para repetir, ir devagar e explicar.', items:[
    ["Can you re**peat** that, please?","kén iú ri-**PÍT** dét, plíz?","Você pode repetir, por favor?"],
    ["Can you **speak** more **slow**ly?","kén iú **SPÍK** mór **SLÔU**-li?","Você pode falar mais devagar?"],
    ["I **don't** under**stand**.","ai **DÔNT** ân-dâr-**STÉND**.","Eu não entendo."],
    ["What does this **mean**?","uót dâz dís **MÍN**?","O que isso significa?"],
    ["How do you **say** \"vala\" in **Eng**lish?","ráu du iú **SÊI** \"vala\" in **ÍN**-glish?","Como se diz \"vala\" em inglês?"],
    ["How do you **spell** it?","ráu du iú **SPÉL** it?","Como se soletra?"],
    ["**Just** a **mo**ment, please.","**DJÂST** â **MÔU**-mânt, plíz.","Só um momento, por favor."],
    ["Let me **think**.","lét mi **TÍNK**.","Deixa eu pensar."],
    ["**Sor**ry, **what** did you **say**?","**SÓ**-ri, **UÓT** did iú **SÊI**?","Desculpe, o que você disse?"],
    ["Is that **right**?","iz dét **RÁIT**?","Está certo?"]]},
  {id:'u3', title:'Na obra', goal:'Falar do canteiro, da equipe e de problemas.', items:[
    ["I **work** for a con**struc**tion **com**pany.","ai **UÂRK** fór â kân-**STRÂK**-shân **KÂM**-pâ-ni.","Trabalho para uma construtora."],
    ["I **man**age the **job** site.","ai **MÉ**-nidj dâ **DJÓB** sáit.","Eu gerencio o canteiro de obras."],
    ["We are in**stall**ing a **sew**er line.","uí ár in-**STÓ**-ling â **SÚ**-âr láin.","Estamos instalando uma rede de esgoto."],
    ["The **trench** is **two** meters **deep**.","dâ **TRÊNTCH** iz **TÚ** mí-târz **DÍP**.","A vala tem dois metros de profundidade."],
    ["**Safe**ty **first**.","**SÊIF**-ti **FÂRST**.","Segurança em primeiro lugar."],
    ["Put on your **hard** hat, please.","pút ón iór **RÁRD** rét, plíz.","Coloque o capacete, por favor."],
    ["The **pump** is not **work**ing.","dâ **PÂMP** iz nót **UÂR**-king.","A bomba não está funcionando."],
    ["We need more **pipes** to**mor**row.","uí níd mór **PÁIPS** tu-**MÓ**-rou.","Precisamos de mais tubos amanhã."],
    ["The **work** is on **sched**ule.","dâ **UÂRK** iz ón **SKÉ**-djul.","A obra está dentro do cronograma."],
    ["We are be**hind** **sched**ule.","uí ár bi-**RÁIND** **SKÉ**-djul.","Estamos atrasados no cronograma."]]},
  {id:'u4', title:'Reunião', goal:'Abrir, concordar, pedir documentos e combinar prazos.', items:[
    ["Let's **start** the **meet**ing.","léts **STÁRT** dâ **MÍ**-ting.","Vamos começar a reunião."],
    ["Could you **send** me the re**port**?","kud iú **SÉND** mi dâ ri-**PÓRT**?","Você poderia me enviar o relatório?"],
    ["I a**gree** with you.","ai â-**GRÍ** uid iú.","Concordo com você."],
    ["I'm **not** **sure** a**bout** that.","aim **NÓT** **XÚR** â-**BÁUT** dét.","Não tenho certeza sobre isso."],
    ["Let me **show** you the **draw**ings.","lét mi **XÔU** iú dâ **DRÓ**-ingz.","Deixe-me mostrar os desenhos."],
    ["Do you have any **ques**tions?","du iú rév é-ni **KUÉS**-tchânz?","Vocês têm alguma pergunta?"],
    ["What's the **dead**line?","uóts dâ **DÉD**-láin?","Qual é o prazo?"],
    ["I'll **check** and **get** back to you.","ail **TCHÉK** énd **GUÉT** bék tu iú.","Vou verificar e te dou retorno."],
    ["Can we **meet** on **Mon**day?","kén uí **MÍT** ón **MÂN**-dêi?","Podemos nos reunir na segunda?"],
    ["**Thank** you for your **time**.","**TÉNK** iú fór iór **TÁIM**.","Obrigado pelo seu tempo."]]},
  {id:'u5', title:'Aeroporto e viagem', goal:'Passar pela imigração, achar o portão e pegar transporte.', items:[
    ["Where is **gate** **twelve**?","uér iz **GUÊIT** **TUÉLV**?","Onde fica o portão doze?"],
    ["Is this **flight** on **time**?","iz dís **FLÁIT** ón **TÁIM**?","Este voo está no horário?"],
    ["I'm here on **busi**ness.","aim rír ón **BÍZ**-nis.","Estou aqui a trabalho."],
    ["I'm **stay**ing for **five** **days**.","aim **STÊI**-ing fór **FÁIV** **DÊIZ**.","Vou ficar cinco dias."],
    ["I'd like an **aisle** seat, please.","aid laik ân **ÁIL** sít, plíz.","Eu gostaria de um assento no corredor."],
    ["Where can I **get** a **tax**i?","uér kén ai **GUÉT** â **TÉK**-si?","Onde eu pego um táxi?"],
    ["How **much** is the **tick**et?","ráu **MÂTCH** iz dâ **TÍ**-kit?","Quanto custa a passagem?"],
    ["Where is the **bath**room?","uér iz dâ **BÉT**-rum?","Onde fica o banheiro?"],
    ["I **lost** my **bag**.","ai **LÓST** mai **BÉG**.","Perdi minha mala."],
    ["Ex**cuse** me, can you **help** me?","iks-**KIÚZ** mi, kén iú **RÉLP** mi?","Com licença, pode me ajudar?"]]},
  {id:'u6', title:'Hotel e restaurante', goal:'Fazer check-in, pedir comida e pagar.', items:[
    ["I have a reser**va**tion.","ai rév â ré-zâr-**VÊI**-shân.","Eu tenho uma reserva."],
    ["What's the **Wi**-Fi **pass**word?","uóts dâ **UÁI**-fai **PÉS**-uârd?","Qual é a senha do Wi-Fi?"],
    ["What **time** is **check**out?","uót **TÁIM** iz **TCHÉK**-áut?","Que horas é o check-out?"],
    ["Is **break**fast in**clud**ed?","iz **BRÉK**-fâst in-**KLÚ**-did?","O café da manhã está incluso?"],
    ["A **ta**ble for **two**, please.","â **TÊI**-bâl fór **TÚ**, plíz.","Uma mesa para dois, por favor."],
    ["I'd like a **cof**fee, please.","aid laik â **KÓ**-fi, plíz.","Eu gostaria de um café, por favor."],
    ["Can I **see** the **me**nu?","kén ai **SÍ** dâ **MÉ**-niu?","Posso ver o cardápio?"],
    ["Can I have the **check**, please?","kén ai rév dâ **TCHÉK**, plíz?","Pode trazer a conta, por favor?"],
    ["Can I **pay** by **card**?","kén ai **PÊI** bai **KÁRD**?","Posso pagar no cartão?"],
    ["It was de**li**cious.","it uóz di-**LÍ**-xâs.","Estava delicioso."]]},
  {id:'u7', title:'Horas, datas e números', goal:'Combinar horários, datas, medidas e valores.', items:[
    ["What **time** is it?","uót **TÁIM** iz it?","Que horas são?"],
    ["It's **three** **thir**ty.","its **TRÍ** **TÂR**-ti.","São três e meia."],
    ["The **meet**ing is at **ten** a.m.","dâ **MÍ**-ting iz ét **TÊN** êi-**ÉM**.","A reunião é às dez da manhã."],
    ["To**day** is **Mon**day.","tu-**DÊI** iz **MÂN**-dêi.","Hoje é segunda-feira."],
    ["The **pro**ject **starts** in **Jan**uary.","dâ **PRÓ**-djékt **STÁRTS** in **DJÉ**-niu-é-ri.","O projeto começa em janeiro."],
    ["The **pipe** is **two** **hun**dred **mil**limeters.","dâ **PÁIP** iz **TÚ** **RÂN**-drâd **MÍ**-li-mí-târz.","O tubo é de duzentos milímetros."],
    ["It **costs** **fif**ty **dol**lars.","it **KÓSTS** **FÍF**-ti **DÓ**-lârz.","Custa cinquenta dólares."],
    ["I'll be **there** at **eight**.","ail bi **DÉR** ét **ÊIT**.","Estarei lá às oito."],
    ["How **long** does it **take**?","ráu **LÓNG** dâz it **TÊIK**?","Quanto tempo leva?"],
    ["**See** you **next** **week**.","**SÍ** iú **NÉKST** **UÍK**.","Até a semana que vem."]]},
  {id:'u8', title:'Minha rotina', goal:'Contar o seu dia com o presente simples.', items:[
    ["I **wake** up at **five**.","ai **UÊIK** âp ét **FÁIV**.","Eu acordo às cinco."],
    ["I **u**sually **start** work at **sev**en.","ai **IÚ**-ju-â-li **STÁRT** uârk ét **SÉ**-vân.","Geralmente começo a trabalhar às sete."],
    ["I **al**ways **check** the **site** in the **morn**ing.","ai **ÓL**-uêiz **TCHÉK** dâ **SÁIT** in dâ **MÓR**-ning.","Sempre vistorio a obra de manhã."],
    ["I **have** **lunch** at **noon**.","ai **RÉV** **LÂNTCH** ét **NÚN**.","Almoço ao meio-dia."],
    ["I **drive** to **work**.","ai **DRÁIV** tu **UÂRK**.","Vou de carro para o trabalho."],
    ["I **stud**y **Eng**lish **ev**ery **day**.","ai **STÂ**-di **ÍN**-glish **É**-vri **DÊI**.","Estudo inglês todo dia."],
    ["I **don't** work on **Sun**days.","ai **DÔNT** uârk ón **SÂN**-dêiz.","Não trabalho aos domingos."],
    ["On **week**ends I **rest**.","ón **UÍK**-éndz ai **RÉST**.","Nos fins de semana eu descanso."],
    ["I **go** to **bed** at **ten**.","ai **GÔU** tu **BÉD** ét **TÊN**.","Vou dormir às dez."],
    ["I'm **tired** to**day**.","aim **TÁI**-ârd tu-**DÊI**.","Estou cansado hoje."]]},
  {id:'u9', title:'O que aconteceu', goal:'Contar fatos de ontem com o passado simples.', items:[
    ["I **worked** **late** yes**ter**day.","ai **UÂRKT** **LÊIT** iés-**TÂR**-dêi.","Trabalhei até tarde ontem."],
    ["We **fin**ished the **con**crete.","uí **FÍ**-nisht dâ **KÓN**-krít.","Terminamos o concreto."],
    ["It **rained** **all** **day**.","it **RÊIND** **ÓL** **DÊI**.","Choveu o dia todo."],
    ["The ma**te**rial ar**rived** **late**.","dâ mâ-**TÍ**-ri-âl â-**RÁIVD** **LÊIT**.","O material chegou atrasado."],
    ["We **had** a **prob**lem with the **pump**.","uí **RÉD** â **PRÓ**-blâm uid dâ **PÂMP**.","Tivemos um problema com a bomba."],
    ["I **called** the **cli**ent.","ai **KÓLD** dâ **KLÁI**-ânt.","Liguei para o cliente."],
    ["What did you **do** on the **week**end?","uót did iú **DÚ** ón dâ **UÍK**-énd?","O que você fez no fim de semana?"],
    ["I **was** at **home**.","ai **UÓZ** ét **RÔUM**.","Eu estava em casa."],
    ["I **did**n't under**stand** the **e**mail.","ai **DÍ**-dânt ân-dâr-**STÉND** di **Í**-mêil.","Não entendi o e-mail."],
    ["We **start**ed the **work** last **month**.","uí **STÁR**-tid dâ **UÂRK** lést **MÂNT**.","Começamos a obra no mês passado."]]},
  {id:'u10', title:'Entrevista de emprego', goal:'Apresentar experiência, pontos fortes e disponibilidade.', items:[
    ["I have eigh**teen** years of ex**pe**rience.","ai rév ei-**TÍN** íârz âv iks-**PÍ**-ri-âns.","Tenho dezoito anos de experiência."],
    ["I **spe**cialize in **wa**ter and **sew**er **sys**tems.","ai **SPÉ**-xâ-laiz in **UÓ**-târ énd **SÚ**-âr **SÍS**-tâmz.","Sou especializado em sistemas de água e esgoto."],
    ["I **man**aged **con**tracts and **bud**gets.","ai **MÉ**-nidjd **KÓN**-trékts énd **BÂ**-djits.","Gerenciei contratos e orçamentos."],
    ["I **start**ed as a **time**keeper.","ai **STÁR**-tid éz â **TÁIM**-kí-pâr.","Comecei como apontador."],
    ["I'm a **team** **play**er.","aim â **TÍM** **PLÊI**-âr.","Eu trabalho bem em equipe."],
    ["I'm **good** at **solv**ing **prob**lems.","aim **GUD** ét **SÓL**-ving **PRÓ**-blâmz.","Sou bom em resolver problemas."],
    ["I'm a**vail**able to re**lo**cate.","aim â-**VÊI**-lâ-bâl tu ri-**LÔU**-kêit.","Tenho disponibilidade para mudar de cidade."],
    ["My **Eng**lish is im**prov**ing **ev**ery **day**.","mai **ÍN**-glish iz im-**PRÚ**-ving **É**-vri **DÊI**.","Meu inglês melhora a cada dia."],
    ["**Why** do you **want** this **job**?","**UÁI** du iú **UÓNT** dís **DJÓB**?","Por que você quer esta vaga?"],
    ["**Thank** you for the oppor**tu**nity.","**TÉNK** iú fór di ó-pâr-**TÚ**-ni-ti.","Obrigado pela oportunidade."]]},
  {id:'u11', title:'Planos e opiniões', goal:'Falar do futuro, comparar e dar opinião.', items:[
    ["I'm **go**ing to **trav**el to **It**aly.","aim **GÔU**-ing tu **TRÉ**-vâl tu **Í**-tâ-li.","Vou viajar para a Itália."],
    ["I'm **go**ing to **vis**it my **fam**ily.","aim **GÔU**-ing tu **VÍ**-zit mai **FÉ**-mi-li.","Vou visitar minha família."],
    ["What are you **go**ing to **do** to**mor**row?","uót ár iú **GÔU**-ing tu **DÚ** tu-**MÓ**-rou?","O que você vai fazer amanhã?"],
    ["I **think** it's a **good** i**de**a.","ai **TÍNK** its â **GUD** ai-**DÍ**-â.","Acho que é uma boa ideia."],
    ["In my o**pin**ion, we need **more** **time**.","in mai ô-**PÍ**-niân, uí níd **MÓR** **TÁIM**.","Na minha opinião, precisamos de mais tempo."],
    ["I'd **like** to **work** a**broad**.","aid **LÁIK** tu **UÂRK** â-**BRÓD**.","Eu gostaria de trabalhar no exterior."],
    ["It's **bet**ter than **last** **year**.","its **BÉ**-târ dén **LÉST** **ÍÂR**.","Está melhor que o ano passado."],
    ["This **pipe** is **big**ger.","dís **PÁIP** iz **BÍ**-gâr.","Este tubo é maior."],
    ["That's the **best** so**lu**tion.","déts dâ **BÉST** sâ-**LÚ**-shân.","Essa é a melhor solução."],
    ["**May**be next **month**.","**MÊI**-bi nékst **MÂNT**.","Talvez no mês que vem."]]},
  {id:'u12', title:'Telefone, e-mail e conversa rápida', goal:'Atender, retornar ligação, escrever e-mail curto e puxar assunto.', items:[
    ["Hel**lo**, this is **Jor**ge **speak**ing.","rê-**LÔU**, dís iz **JÓR**-ji **SPÍ**-king.","Alô, aqui é o Jorge falando."],
    ["Can I **speak** to the **man**ager?","kén ai **SPÍK** tu dâ **MÉ**-ni-djâr?","Posso falar com o gerente?"],
    ["I'll **call** you **back**.","ail **KÓL** iú **BÉK**.","Eu te ligo de volta."],
    ["I'm **sor**ry, I'm **late**.","aim **SÓ**-ri, aim **LÊIT**.","Desculpe, estou atrasado."],
    ["**How** are you?","**RÁU** ár iú?","Como vai você?"],
    ["**Fine**, **thanks**. And **you**?","**FÁIN**, **TÉNKS**. énd **IÚ**?","Bem, obrigado. E você?"],
    ["How was your **week**end?","ráu uóz iór **UÍK**-énd?","Como foi seu fim de semana?"],
    ["**Please** find the re**port** at**tached**.","**PLÍZ** fáind dâ ri-**PÓRT** â-**TÉTCHT**.","Segue o relatório em anexo."],
    ["**Best** re**gards**.","**BÉST** ri-**GÁRDZ**.","Atenciosamente."],
    ["**What**ever!","uâ-**RÉ**-vâr!","Tanto faz!"]]}
];
/* Vocabulário técnico de saneamento (uso no trabalho) */
const TECH = [
  ["**wa**ter **treat**ment plant","**UÓ**-târ **TRÍT**-mânt plént","ETA (estação de tratamento de água)"],
  ["**waste**water **treat**ment plant","**UÊIST**-uó-târ **TRÍT**-mânt plént","ETE (estação de tratamento de esgoto)"],
  ["**sew**er **net**work","**SÚ**-âr **NÉT**-uârk","rede de esgoto"],
  ["**man**hole","**MÉN**-rôul","poço de visita (PV)"],
  ["**pump**ing **sta**tion","**PÂM**-ping **STÊI**-shân","estação elevatória"],
  ["**trench**","**TRÊNTCH**","vala"],
  ["**slope**","**SLÔUP**","declividade"],
  ["**sludge**","**SLÂDJ**","lodo"],
  ["**valve**","**VÉLV**","registro, válvula"],
  ["**res**ervoir","**RÉ**-zâr-vuar","reservatório"],
  ["**flow** rate","**FLÔU** rêit","vazão"],
  ["**job** site","**DJÓB** sáit","canteiro de obras"],
  ["**fore**man","**FÓR**-mân","encarregado"],
  ["in**spec**tor","in-**SPÉK**-târ","fiscal"],
  ["**ten**der","**TÊN**-dâr","licitação"],
  ["**bud**get","**BÂ**-djit","orçamento"]
];
/* Perguntas para responder em voz alta (etapa Falar sem IA) */
const QA = [
  {u:'u1', q:"What's your **name**?", qpt:'Qual é o seu nome?', a:"My **name** is **Jor**ge."},
  {u:'u1', q:"What do you **do**?", qpt:'O que você faz?', a:"I'm a **ci**vil engi**neer**."},
  {u:'u1', q:"Where are you **from**?", qpt:'De onde você é?', a:"I'm from Bra**zil**."},
  {u:'u2', q:"Do you under**stand**?", qpt:'Você entende?', a:"**Sor**ry, can you re**peat** that, please?"},
  {u:'u3', q:"What are you **work**ing on?", qpt:'Em que você está trabalhando?', a:"We are in**stall**ing a **sew**er line."},
  {u:'u3', q:"Is the **work** on **sched**ule?", qpt:'A obra está no prazo?', a:"Yes, the **work** is on **sched**ule."},
  {u:'u4', q:"What's the **dead**line?", qpt:'Qual é o prazo?', a:"The **dead**line is next **Fri**day."},
  {u:'u5', q:"What's the **pur**pose of your **vis**it?", qpt:'Qual o motivo da sua visita?', a:"I'm here on **busi**ness."},
  {u:'u5', q:"How **long** are you **stay**ing?", qpt:'Quanto tempo vai ficar?', a:"I'm **stay**ing for **five** **days**."},
  {u:'u6', q:"Can I **help** you?", qpt:'Posso ajudar?', a:"I have a reser**va**tion."},
  {u:'u7', q:"What **time** do you **start** work?", qpt:'Que horas você começa a trabalhar?', a:"I **start** work at **sev**en."},
  {u:'u8', q:"What do you **do** on **week**ends?", qpt:'O que você faz nos fins de semana?', a:"On **week**ends I **rest**."},
  {u:'u9', q:"What did you **do** yes**ter**day?", qpt:'O que você fez ontem?', a:"I **worked** **late** yes**ter**day."},
  {u:'u10', q:"Tell me a**bout** your ex**pe**rience.", qpt:'Fale da sua experiência.', a:"I have eigh**teen** years of ex**pe**rience in con**struc**tion."},
  {u:'u10', q:"**Why** do you **want** this **job**?", qpt:'Por que você quer esta vaga?', a:"I **want** to **grow** and **work** with **wa**ter **sys**tems."},
  {u:'u11', q:"What are you **go**ing to **do** next **year**?", qpt:'O que você vai fazer ano que vem?', a:"I'm **go**ing to **trav**el to **It**aly."},
  {u:'u12', q:"How was your **week**end?", qpt:'Como foi seu fim de semana?', a:"It was **good**, **thanks**."}
];
/* Temas da fluência 4-3-2 (adaptado para iniciante: 90 / 60 / 45 segundos) */
const FLUENCY = [
  {pt:'Apresente-se: nome, profissão, cidade e o que você faz.', hints:["My **name** is…","I'm a **ci**vil engi**neer**.","I **work** with…"]},
  {pt:'Descreva a sua rotina de um dia de semana.', hints:["I **wake** up at…","I **start** work at…","In the **eve**ning I…"]},
  {pt:'Conte como está a obra em que você trabalha.', hints:["We are in**stall**ing…","The **work** is…","We **need**…"]},
  {pt:'Conte o que você fez ontem.', hints:["Yes**ter**day I…","Then I…","After **that**…"]},
  {pt:'Fale dos seus planos para o próximo ano.', hints:["I'm **go**ing to…","I'd **like** to…","**May**be…"]},
  {pt:'Explique um problema da obra e a solução.', hints:["We **had** a **prob**lem with…","The so**lu**tion **was**…","**Now** it…"]},
  {pt:'Responda: por que devemos contratar você?', hints:["I have… years of ex**pe**rience.","I'm **good** at…","I can…"]},
  {pt:'Fale da sua cidade e da sua família.', hints:["I **live** in…","My **fam**ily…","I **like**…"]}
];
/* Treino de sons: contrastes difíceis para quem fala português do Brasil */
const SOUNDS = [
  {id:'i', name:'ship × sheep', tip:'O "i" curto (ship) é relaxado, quase um "ê" fechado e rápido. O "ee" longo (sheep) é um "iii" esticado, sorrindo.', pairs:[['ship','sheep'],['live','leave'],['sit','seat'],['fill','feel'],['bit','beat'],['still','steal'],['hill','heal'],['chip','cheap']]},
  {id:'ae', name:'bad × bed', tip:'Em "bad" abra bem a boca, entre "á" e "é". Em "bed" é o "é" do português.', pairs:[['bad','bed'],['man','men'],['sad','said'],['pan','pen'],['bat','bet'],['had','head'],['sand','send'],['bag','beg']]},
  {id:'th', name:'think × sink', tip:'No "th" sem voz, ponha a ponta da língua entre os dentes e sopre. Não troque por "f", "t" ou "s".', pairs:[['think','sink'],['three','tree'],['thank','tank'],['thin','tin'],['path','pass'],['both','boat'],['mouth','mouse'],['thought','taught']]},
  {id:'dh', name:'they × day', tip:'No "th" com voz, a língua fica entre os dentes e vibra, como um "d" bem suave.', pairs:[['they','day'],['then','den'],['those','doze'],['there','dare'],['though','dough'],['breathe','breed']]},
  {id:'r', name:'rat × hat', tip:'O "r" inglês não é o "rr" de "carro". Curve a língua para trás sem encostar no céu da boca. O nosso "rr" soa como o "h" inglês.', pairs:[['rat','hat'],['red','head'],['rope','hope'],['ride','hide'],['road','hold'],['rot','hot']]},
  {id:'uh', name:'cut × cot', tip:'"cut" é um "â" curto e relaxado. "cot" é um "á" bem aberto.', pairs:[['cut','cot'],['luck','lock'],['cup','cop'],['duck','dock'],['hut','hot'],['nut','not']]},
  {id:'mn', name:'team × teen', tip:'No fim da palavra, feche os lábios no "m" e encoste a língua atrás dos dentes no "n". Não transforme em vogal nasal.', pairs:[['team','teen'],['some','sun'],['came','cane'],['seem','seen'],['gum','gun'],['comb','cone']]},
  {id:'ed', name:'work × worked', tip:'O -ed do passado quase não tem vogal: "worked" soa "uârkt". Só vira "id" depois de t ou d, como em "started".', pairs:[['I work','I worked'],['we clean','we cleaned'],['they call','they called'],['I walk','I walked'],['you help','you helped'],['we finish','we finished']]}
];
const SITUATIONS = [
  {id:'hotel', cat:'Viagem', title:'Check-in no hotel', role:'a hotel receptionist in Chicago', setting:'Você chega ao hotel em Chicago para uma conferência de saneamento.', m:[['nome','Diga seu nome e que tem reserva'],['wifi','Pergunte a senha do Wi-Fi'],['cafe','Pergunte o horário do café da manhã']]},
  {id:'imigracao', cat:'Viagem', title:'Imigração no aeroporto', role:'a U.S. immigration officer', setting:'Você desembarca nos EUA para uma viagem de trabalho.', m:[['origem','Diga de onde você é'],['motivo','Explique que é viagem de negócios'],['tempo','Diga quantos dias vai ficar']]},
  {id:'cafe', cat:'Viagem', title:'Pedindo um café', role:'a barista in a coffee shop', setting:'Você entra numa cafeteria antes da conferência.', m:[['pedido','Peça um café e diga o tamanho'],['comer','Peça algo para comer'],['pagar','Pergunte o preço e pague com cartão']]},
  {id:'restaurante', cat:'Viagem', title:'Jantar no restaurante', role:'a waiter in a restaurant', setting:'Você janta com colegas depois do congresso.', m:[['mesa','Peça uma mesa para três pessoas'],['prato','Peça um prato e uma bebida'],['conta','Peça a conta']]},
  {id:'entrevista', cat:'Trabalho', title:'Entrevista de emprego', role:'an HR manager at an international water and sanitation company', setting:'Entrevista curta para vaga de engenheiro de obras de saneamento.', m:[['apresenta','Apresente-se: nome e profissão'],['experiencia','Diga quantos anos de experiência você tem'],['porque','Diga por que você quer a vaga']]},
  {id:'obra', cat:'Trabalho', title:'Visita na obra', role:'an American site supervisor visiting a sewer network job site', setting:'Um supervisor estrangeiro visita a obra de rede de esgoto.', m:[['progresso','Diga como está o andamento da obra'],['problema','Relate um problema (água na vala, falta de tubo)'],['seguranca','Peça para ele usar o capacete']]},
  {id:'reuniao', cat:'Trabalho', title:'Reunião com o cliente', role:'the client project manager from the water utility', setting:'Reunião rápida de acompanhamento da obra.', m:[['status','Informe a situação do cronograma'],['pedido','Peça um documento ou desenho'],['proxima','Combine a próxima reunião (dia e hora)']]},
  {id:'conferencia', cat:'Trabalho', title:'Conferência de engenharia', role:'a Canadian engineer at the coffee break of a water conference', setting:'Intervalo de café numa conferência internacional de água.', m:[['apresenta','Apresente-se e diga de onde você é'],['trabalho','Conte o que você faz'],['contato','Peça o e-mail ou o LinkedIn da pessoa']]},
  {id:'telefone', cat:'Trabalho', title:'Ligação de um fornecedor', role:'a pipe supplier calling about a delivery', setting:'Um fornecedor liga para confirmar a entrega de tubos.', m:[['atende','Atenda e diga quem fala'],['data','Confirme o dia e a hora da entrega'],['retorno','Diga que vai checar e ligar de volta']]},
  {id:'aula', cat:'Estudo', title:'Primeiro dia de aula', role:'an English teacher on the first day of class', setting:'Primeiro dia de aula: cada aluno se apresenta.', m:[['nome','Diga seu nome e sua cidade'],['profissao','Diga sua profissão'],['gosto','Diga algo de que você gosta']]}
];
const TOPICS = ['Meu trabalho na obra','Minha rotina','Água e esgoto','Viagem de trabalho','Minha família','Meu fim de semana','O que estudei na aula de sábado'];
const MODES = {
  laminar:{name:'Laminar', short:'Calma e paciente', rule:'Tom calmo, paciente e encorajador. Corrija só o erro mais importante de cada vez.'},
  transicao:{name:'Transição', short:'Direta, sem rodeio', rule:'Tom direto e objetivo. Corrija na hora e peça frase completa (sujeito + verbo + complemento).'},
  turbulento:{name:'Turbulento', short:'Exigente, sem moleza', rule:'Tom exigente e firme, com humor seco, sempre respeitoso, sem palavrão e sem humilhar. Não aceite respostas de uma palavra. Corrija todos os erros relevantes.'}
};

/* Trilha: sequência do American English File 1 (3ª ed.). Só títulos e objetivos; o conteúdo é próprio. */
const TRAIL = [];
(function(){
  const F = (n, items) => items.forEach(x => TRAIL.push({file:n, ...x}));
  F(1,[{id:'1A',t:'Welcome to the class',g:'verbo be (+), pronomes I, you, he...',v:'dias da semana, números 0–20',p:'sons de vogais, sílaba forte',u:'u1'},
    {id:'1B',t:'One world',g:'verbo be (–) e (?)',v:'países, números 21–100',p:'/ə/, sons /tʃ/ /ʃ/ /dʒ/',u:'u1'},
    {id:'1C',t:"What's your email?",g:'adjetivos possessivos: my, your...',v:'linguagem da sala de aula',p:'o alfabeto, frase forte',u:'u2'},
    {id:'PE1',k:'pe',t:'Checking in',g:'Practical English: check-in no hotel',v:'no hotel',p:'entonação de perguntas',u:'u6'}]);
  F(2,[{id:'2A',t:'Are you neat or messy?',g:'substantivos no singular e plural',v:'objetos; in, on, under',p:'-s e -es finais',u:'u3'},
    {id:'2B',t:'Made in America',g:'adjetivos',v:'cores, adjetivos, very / really',p:'vogais longas e curtas',u:'u3'},
    {id:'2C',t:'Slow down!',g:'imperativo, let’s',v:'sentimentos',p:'ligação entre palavras',u:'u4'},
    {id:'R12',k:'rv',t:'Review 1 & 2',g:'revisão dos Files 1 e 2',v:'revisão',p:'revisão',u:'u2'}]);
  F(3,[{id:'3A',t:'America: the good and the bad',g:'simple present (+) e (–)',v:'verb phrases: cook dinner...',p:'-s da terceira pessoa',u:'u8'},
    {id:'3B',t:'9 to 5',g:'simple present (?)',v:'profissões',p:'/ər/',u:'u8'},
    {id:'3C',t:'Love me, love my dog',g:'ordem das palavras na pergunta',v:'palavras interrogativas',p:'frase forte',u:'u4'},
    {id:'PE2',k:'pe',t:'Buying a coffee',g:'Practical English: pedir um café',v:'dizer as horas',p:'entonação educada',u:'u7'}]);
  F(4,[{id:'4A',t:'Family photos',g:"possessivo 's, Whose...?",v:'família',p:'/ʌ/, a letra o',u:'u1'},
    {id:'4B',t:'From morning to night',g:'preposições de tempo e lugar',v:'rotina diária',p:'ligação entre palavras',u:'u8'},
    {id:'4C',t:'Blue Zones',g:'advérbios de frequência',v:'meses, expressões de frequência',p:'a letra h',u:'u8'},
    {id:'R34',k:'rv',t:'Review 3 & 4',g:'revisão dos Files 3 e 4',v:'revisão',p:'revisão',u:'u8'}]);
  F(5,[{id:'5A',t:'Vote for me!',g:'can / can’t',v:'verb phrases',p:'frase forte',u:'u10'},
    {id:'5B',t:'A quiet life?',g:'present continuous',v:'barulhos: verbos',p:'/ŋ/',u:'u3'},
    {id:'5C',t:'A city for all seasons',g:'simple present × present continuous',v:'clima e estações',p:'nomes de lugares',u:'u7'},
    {id:'PE3',k:'pe',t:'Buying clothes',g:'Practical English: comprar roupas',v:'roupas',p:'entonação',u:'u6'}]);
  F(6,[{id:'6A',t:'A North African story',g:'pronomes objeto: me, you, him...',v:'palavras de uma história',p:'/aɪ/, /ɪ/ e /i/',u:'u12'},
    {id:'6B',t:'The second Friday in July',g:'like + verbo -ing',v:'datas, números ordinais',p:'/ð/ e /θ/',u:'u7'},
    {id:'6C',t:'Making music',g:'revisão: be ou do?',v:'música',p:'dar opinião',u:'u11'},
    {id:'R56',k:'rv',t:'Review 5 & 6',g:'revisão dos Files 5 e 6',v:'revisão',p:'revisão',u:'u12'}]);
  F(7,[{id:'7A',t:'Selfies',g:'simple past do be: was / were',v:'formação de palavras',p:'frase forte',u:'u9'},
    {id:'7B',t:'Wrong name, wrong place',g:'simple past: verbos regulares',v:'expressões de passado',p:'terminação -ed',u:'u9'},
    {id:'7C',t:'Happy New Year?',g:'simple past: verbos irregulares',v:'go, have, get',p:'frase forte',u:'u9'},
    {id:'PE4',k:'pe',t:'Asking for directions',g:'Practical English: pedir direções',v:'direções',p:'entonação',u:'u5'}]);
  F(8,[{id:'8A',t:'A murder mystery',g:'simple past regular e irregular',v:'verbos irregulares',p:'verbos no passado',u:'u9'},
    {id:'8B',t:'A house with a history',g:'there is / there are, some / any',v:'a casa',p:'/ɛr/ e /ɪr/',u:'u6'},
    {id:'8C',t:'Haunted rooms',g:'there was / there were',v:'preposições de lugar e movimento',p:'letras mudas',u:'u5'},
    {id:'R78',k:'rv',t:'Review 7 & 8',g:'revisão dos Files 7 e 8',v:'revisão',p:'revisão',u:'u9'}]);
  F(9,[{id:'9A',t:'#mydinnerlastnight',g:'contáveis e incontáveis, a / an, some / any',v:'comida e bebida',p:'as letras ea',u:'u6'},
    {id:'9B',t:'White gold',g:'how much / how many',v:'embalagens',p:'/ʃ/ e /s/',u:'u7'},
    {id:'9C',t:'Facts and figures',g:'comparativos',v:'números grandes',p:'/ər/',u:'u11'},
    {id:'PE5',k:'pe',t:'Ordering a meal',g:'Practical English: pedir uma refeição',v:'cardápio',p:'entonação',u:'u6'}]);
  F(10,[{id:'10A',t:'The most dangerous place…',g:'superlativos',v:'lugares e prédios',p:'grupos de consoantes',u:'u11'},
    {id:'10B',t:'Five continents in a day',g:'be going to (planos)',v:'viagem a cidades',p:'frase forte',u:'u11'},
    {id:'10C',t:'The fortune-teller',g:'be going to (previsões)',v:'verb phrases',p:'sílaba forte',u:'u11'},
    {id:'R910',k:'rv',t:'Review 9 & 10',g:'revisão dos Files 9 e 10',v:'revisão',p:'revisão',u:'u11'}]);
  F(11,[{id:'11A',t:'Culture shock',g:'advérbios de modo',v:'advérbios comuns',p:'fala encadeada',u:'u12'},
    {id:'11B',t:'Experiences or things?',g:'verbos + infinitivo',v:'verbos com to',p:'to fraco',u:'u11'},
    {id:'11C',t:'How smart is your phone?',g:'artigo: the ou sem the',v:'celular e internet',p:'pronúncia de the',u:'u12'},
    {id:'PE6',k:'pe',t:'Getting to the airport',g:'Practical English: ir ao aeroporto',v:'transporte',p:'entonação',u:'u5'}]);
  F(12,[{id:'12A',t:"I've seen it ten times!",g:'present perfect',v:'particípios irregulares',p:'frase forte',u:'u10'},
    {id:'12B',t:"He's been everywhere!",g:'present perfect × simple past',v:'verbos irregulares',p:'particípios',u:'u10'},
    {id:'12C',t:'The final interview',g:'revisão: perguntas',v:'revisão geral',p:'revisão',u:'u10'},
    {id:'R1112',k:'rv',t:'Review 11 & 12',g:'revisão dos Files 11 e 12',v:'revisão',p:'revisão',u:'u10'}]);
})();
const lessonById = id => TRAIL.find(l => l.id === id) || TRAIL[0];
const coreById = id => CORE.find(u => u.id === id) || CORE[0];
const ALL_CORE = CORE.flatMap(u => u.items.map(([en, reading, pt]) => ({en, reading, pt, u:u.id})));
