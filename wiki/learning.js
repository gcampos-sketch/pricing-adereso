/* Practice scenarios with fictitious data. Each lesson links to the current Notion source. */
(() => {
  const desk = ['3219c274-7df5-81fb-9ff4-e81e7fe26ec0', 'Desk'];
  const studio = ['3219c274-7df5-8164-a637-c10ea3173d69', 'Studio'];
  const engage = ['3219c274-7df5-81d2-9358-fac3f6ceb4ca', 'Engage'];
  const experience = ['3219c274-7df5-81f4-89d0-e64f61af621b', 'Experience'];
  const combos = ['1ccd3655-f462-4f53-8e06-ef79f9ac23de', 'Combinaciones de productos'];
  const faq = ['65311c27-8987-475c-8b86-4ea065365912', 'Preguntas frecuentes de demos'];
  const checklist = ['00dbb7ae-5e37-47cc-8451-254c67a35927', 'Casos por perfil de comprador'];
  const lessons = [
    {
      short: 'La suite', title: 'Explica la suite en un minuto',
      aim: 'Parte por la necesidad del cliente. Luego identifica qué módulo hace el trabajo y cómo medir el resultado.',
      scene: 'Una consulta, tres momentos', sources: [desk, studio, experience],
      frames: [
        { lane: 'Atender', module: 'Desk', title: 'Una consulta se convierte en ticket', detail: 'El equipo recibe la pregunta en una bandeja y se hace cargo del caso.', visual: 'ticket', label: 'Ticket #4821', rows: ['¿Dónde está mi pedido?', 'Bandeja de atención'] },
        { lane: 'Automatizar', module: 'Studio', title: 'Un agente resuelve lo repetitivo', detail: 'Si necesita intervención humana, deriva la conversación con su contexto.', visual: 'chat', label: 'Conversación', rows: ['¿Puedes revisar mi pedido?', 'Estoy consultando tu pedido.'] },
        { lane: 'Medir', module: 'Experience', title: 'El cliente evalúa su atención', detail: 'Al cerrar, una encuesta permite saber cómo vivió el cliente la atención.', visual: 'rating', label: 'Encuesta post-atención', rows: ['¿Qué tan satisfecho quedaste?', 'Respuesta enviada'] },
      ],
      question: 'Un equipo quiere reunir sus consultas entrantes en una sola bandeja. ¿Qué módulo mostrarías primero?',
      answers: [
        ['Desk', true, 'Desk centraliza los tickets de atención y permite distribuirlos al equipo.'],
        ['Engage', false, 'Engage sirve para iniciar campañas salientes. La necesidad aquí parte de consultas entrantes.'],
        ['Experience', false, 'Experience mide la satisfacción. La bandeja operativa corresponde a Desk.'],
      ],
    },
    {
      short: 'Desk', title: 'Sigue un ticket hasta su resolución',
      aim: 'Explica cómo llega una consulta, quién se hace cargo y qué ayuda al equipo a priorizar.',
      scene: 'De la bandeja a la resolución', sources: [desk, ['3219c274-7df5-8105-a469-c3947741d85a', 'Funciones y asignación']],
      videos: [desk[0]],
      frames: [
        { lane: 'Entra', module: 'Desk', title: 'Llega una consulta desde WhatsApp', detail: 'El canal y la conversación quedan visibles en el ticket.', visual: 'ticket', label: 'Ticket #4821', rows: ['WhatsApp · ¿Dónde está mi pedido?', 'Sin asignar'] },
        { lane: 'Se asigna', module: 'Desk', title: 'Un equipo toma el caso', detail: 'El ticket pasa a la cola que le corresponde según las reglas de asignación de la cuenta.', visual: 'ticket', label: 'Ticket #4821', rows: ['Equipo · Despachos', 'Asignado'] },
        { lane: 'Se resuelve', module: 'Desk', title: 'La respuesta queda registrada', detail: 'El equipo responde al cliente y cierra la atención una vez resuelta.', visual: 'chat', label: 'Ticket #4821', rows: ['¿Dónde está mi pedido?', 'Está en reparto. Te comparto el seguimiento.'] },
      ],
      question: 'En una demo, el cliente quiere comprobar quién atiende una consulta y dónde queda el historial. ¿Qué conviene mostrar?',
      answers: [
        ['Solo un gráfico de satisfacción', false, 'La encuesta explica la percepción del cliente. Aquí necesitas mostrar la operación del ticket.'],
        ['El ticket, su asignación y la conversación', true, 'Ese recorrido muestra entrada, responsable y trazabilidad con el mismo caso.'],
        ['Una campaña a toda la base', false, 'La campaña resuelve un envío saliente. El ticket entrante es el ejemplo que responde a la pregunta.'],
      ],
    },
    {
      short: 'Studio', title: 'Diseña el paso de la IA al equipo',
      aim: 'Muestra qué puede resolver un agente IA con sus fuentes y cuándo necesita derivar la conversación.',
      scene: 'Un agente consulta, responde y deriva', sources: [studio, ['3219c274-7df5-819d-82dc-d84e31e66924', 'Tipos de agente']],
      videos: [studio[0]],
      frames: [
        { lane: 'Consulta', module: 'Studio', title: 'El cliente pregunta por su pedido', detail: 'El agente identifica la solicitud y usa la fuente configurada para buscar el estado.', visual: 'chat', label: 'Agente de pedidos', rows: ['¿Ya salió el pedido 4821?', 'Voy a revisar el estado.'] },
        { lane: 'Respuesta', module: 'Studio', title: 'La respuesta usa un dato disponible', detail: 'En este ejemplo, la fuente devuelve que el pedido está en reparto.', visual: 'result', label: 'Consulta de pedido', rows: ['Pedido 4821', 'En reparto'] },
        { lane: 'Derivación', module: 'Desk', title: 'Un humano recibe el contexto', detail: 'El cliente quiere cambiar la dirección. El agente deriva la solicitud para que el equipo pueda gestionarla.', visual: 'ticket', label: 'Derivación · Despachos', rows: ['Pedido 4821 · cambio de dirección', 'Contexto adjunto al ticket'] },
      ],
      question: 'El cliente pide que el agente cambie direcciones y aún falta validar la integración con su sistema. ¿Qué planteas?',
      answers: [
        ['Ofrecer el cambio automático de inmediato', false, 'Para modificar un dato necesitas confirmar acceso, permisos y alcance de la integración.'],
        ['Ocultar esa parte del flujo', false, 'Mostrar la ruta a un humano ayuda a explicar qué sí puedes demostrar y qué falta validar.'],
        ['Demostrar consulta y derivación. Validar la escritura aparte', true, 'Separas lo demostrable del acceso y las condiciones necesarias para automatizar el cambio.'],
      ],
    },
    {
      short: 'Engage', title: 'Arma una campaña con un objetivo',
      aim: 'Distingue audiencia, plantilla y resultado. Usa WhatsApp como el caso base de este ejercicio.',
      scene: 'De una audiencia a una respuesta', sources: [engage, ['2681ea81-e01c-4bc8-8f82-ca0be7cabc25', 'Casos de campaña']],
      frames: [
        { lane: 'Audiencia', module: 'Engage', title: 'Selecciona un grupo pertinente', detail: 'El equipo elige contactos con pedidos listos para retiro y revisa los requisitos del canal.', visual: 'result', label: 'Audiencia', rows: ['Pedidos listos para retiro', 'Revisar consentimiento y elegibilidad'] },
        { lane: 'Plantilla', module: 'Engage', title: 'Revisa el mensaje antes del envío', detail: 'La plantilla les dice a los clientes qué ocurrió y qué deben hacer.', visual: 'chat', label: 'Vista previa · WhatsApp', rows: ['Tu pedido está listo para retiro.', 'Revisar destinatarios y plantilla'] },
        { lane: 'Seguimiento', module: 'Engage', title: 'Consulta el resultado del envío', detail: 'Separa las métricas disponibles de lo que el cliente haga después, como retirar su compra.', visual: 'result', label: 'Resultado de la campaña', rows: ['Entregas y respuestas', 'Retiro confirmado: validar en su sistema'] },
      ],
      question: 'Un negocio quiere avisar a clientes con pedidos listos para retiro. ¿Qué entregable mostrarías?',
      answers: [
        ['Una encuesta de satisfacción sin aviso', false, 'Una encuesta puede servir después de la atención. Primero hay que enviar el aviso a la audiencia correcta.'],
        ['Un flujo de campaña con audiencia, plantilla y seguimiento', true, 'La demo vincula el segmento y el mensaje con el resultado que se puede medir.'],
        ['Una base completa sin segmentar', false, 'El aviso solo aplica a pedidos listos. Revisa el segmento y los requisitos del canal antes del envío.'],
      ],
    },
    {
      short: 'Experience', title: 'Mide cómo fue la atención',
      aim: 'Demuestra cuándo se envía una encuesta e interpreta sus respuestas junto al volumen observado.',
      scene: 'De un ticket cerrado a una señal de mejora', sources: [experience, ['32f9c274-7df5-8153-ae52-ee20536d1d83', 'Métricas de satisfacción']],
      frames: [
        { lane: 'Cierre', module: 'Desk', title: 'Termina la atención', detail: 'La atención queda cerrada y puede iniciar una encuesta si está configurada.', visual: 'ticket', label: 'Ticket #4821', rows: ['Entrega confirmada', 'Cerrado'] },
        { lane: 'Encuesta', module: 'Experience', title: 'El cliente responde', detail: 'La encuesta mide la percepción del contacto que decidió responder.', visual: 'rating', label: 'Satisfacción post-atención', rows: ['¿Qué tan satisfecho quedaste?', 'Ejemplo de respuesta: 4 de 5'] },
        { lane: 'Lectura', module: 'Experience', title: 'Lee el dato junto con su cobertura', detail: 'Compara grupos con su cantidad de respuestas y el período, antes de sacar una conclusión.', visual: 'result', label: 'Ejemplo de análisis', rows: ['Respuestas favorables · 8 de 10', 'Período · Última semana'] },
      ],
      question: 'Un canal tiene buen resultado, pero solo dos respuestas. ¿Qué dices al cliente?',
      answers: [
        ['Es una garantía de calidad de todo el canal', false, 'Una muestra pequeña describe las respuestas observadas y deja fuera a quienes no respondieron.'],
        ['El dato mide automáticamente el desempeño de todo el equipo', false, 'La encuesta mide percepción y debe leerse con volumen, período y contexto.'],
        ['Es una señal inicial. Mostremos cuántas personas respondieron', true, 'Dar la base y el período permite interpretar la señal con el alcance correcto.'],
      ],
    },
    {
      short: 'Combinaciones', title: 'Conecta los módulos en un caso',
      aim: 'Cuenta un recorrido de punta a punta y deja claro qué módulo hace cada parte.',
      scene: 'Un recordatorio que termina con atención humana', sources: [combos, engage, studio, desk],
      frames: [
        { lane: 'Iniciar', module: 'Engage', title: 'El cliente recibe un recordatorio', detail: 'La campaña inicia la conversación con una audiencia definida.', visual: 'chat', label: 'WhatsApp · Retiro de pedido', rows: ['Tu pedido está listo para retiro.', '¿Puedo retirarlo mañana?'] },
        { lane: 'Responder', module: 'Studio', title: 'El agente aclara el horario', detail: 'La automatización responde con la información configurada para ese local.', visual: 'chat', label: 'Agente de retiro', rows: ['¿Puedo retirarlo mañana?', 'Puedes retirarlo dentro del horario del local.'] },
        { lane: 'Resolver', module: 'Desk', title: 'El equipo toma una excepción', detail: 'Si el cliente necesita cambiar de sucursal, el equipo recibe un ticket con el contexto.', visual: 'ticket', label: 'Ticket · Cambio de sucursal', rows: ['Solicitud de cambio de tienda', 'Equipo · Retiros'] },
      ],
      question: 'El cliente quiere centralizar mensajes entrantes y automatizar preguntas frecuentes. ¿Con qué combinación empiezas?',
      answers: [
        ['Engage + Experience', false, 'Esa combinación apunta a campañas y satisfacción. Aquí importan bandeja de atención y automatización.'],
        ['Desk + Studio', true, 'Desk concentra las conversaciones y Studio automatiza las respuestas o deriva al equipo.'],
        ['Experience por sí solo', false, 'Medir satisfacción puede ser un paso posterior. La necesidad actual es recibir y atender consultas.'],
      ],
    },
    {
      short: 'Demo comercial', title: 'Ensaya una demo con alcance claro',
      aim: 'En cinco minutos, explica el problema, muestra un flujo y cierra con qué medir y qué validar.',
      scene: 'Tu guion para una primera demo', sources: [checklist, faq, ['923e1a37-65c6-4bba-9a4e-c43ae8437b80', 'Alcance comercial y precios']],
      frames: [
        { lane: 'Descubrir', module: 'Cliente', title: 'Pide un caso real del equipo', detail: 'Pregunta por canal, volumen y qué pasa hoy cuando la consulta requiere escalamiento.', visual: 'chat', label: 'Discovery', rows: ['¿Qué pregunta se repite durante la semana?', 'Los clientes preguntan por sus pedidos.'] },
        { lane: 'Mostrar', module: 'Demo', title: 'Recorre un solo caso completo', detail: 'Usa un ejemplo representativo para explicar qué se automatiza y cuándo interviene el equipo.', visual: 'ticket', label: 'Ejemplo', rows: ['Consulta de pedido → respuesta', 'Excepción → derivación al equipo'] },
        { lane: 'Acordar', module: 'Próximo paso', title: 'Aterriza la prueba y sus límites', detail: 'Acordar una métrica y revisar requisitos de cuenta o integración le da un siguiente paso concreto a la demo.', visual: 'result', label: 'Criterio de una prueba', rows: ['Qué medir · resolución de consultas', 'Qué validar · acceso a pedidos'] },
      ],
      question: 'Piden confirmar ahora una función con habilitación por cuenta. ¿Cómo cerrarías la demo?',
      answers: [
        ['Confirmarla para todos con una fecha estimada', false, 'Primero verifica disponibilidad, requisitos y alcance en la edición vigente y con el equipo.'],
        ['Dejar la conversación sin un próximo paso', false, 'Una validación acordada ayuda a avanzar con evidencia.'],
        ['Acordar qué validar y dejar un criterio de éxito', true, 'Un próximo paso acotado permite avanzar sin convertir una condición pendiente en un compromiso.'],
      ],
    },
  ];

  window.mountWikiStudy = ({ el, jump }) => {
    const id = name => document.getElementById(name);
    const nav = id('wiki-days');
    const lessonPane = id('wiki-lesson');
    const sourcesPane = id('wiki-study-sources');
    const mediaPane = id('wiki-study-media');
    const progress = id('wiki-week-progress');
    const progressText = id('wiki-progress-text');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let lessonIndex = 0, done = new Set(), scope = '', initialized = false;
    let sourceIds = new Set(), clipsByChapter = new Map(), mediaKey = '', stopPlayback = () => {};

    const key = () => scope ? 'adereso-wiki-study/v1/' + scope : '';
    function remember() {
      if (!key()) return;
      try { localStorage.setItem(key(), JSON.stringify({ day: lessonIndex, done: [...done] })); } catch { /* progress stays in memory */ }
    }
    function readProgress() {
      try {
        const saved = key() && JSON.parse(localStorage.getItem(key()) || 'null');
        if (!saved) return;
        if (Number.isInteger(saved.day) && saved.day >= 0 && saved.day < lessons.length) lessonIndex = saved.day;
        done = new Set(Array.isArray(saved.done) ? saved.done.filter(i => Number.isInteger(i) && i >= 0 && i < lessons.length) : []);
      } catch { /* storage is optional */ }
    }
    const button = (label, className = '') => {
      const element = el('button', className, label);
      element.type = 'button';
      return element;
    };
    function updateProgress() {
      progress.value = done.size;
      progressText.textContent = done.size === lessons.length ? 'Ruta completada' : done.size + ' de ' + lessons.length + ' días completados';
      for (const [i, item] of [...nav.children].entries()) {
        item.dataset.done = String(done.has(i));
        item.querySelector('span').textContent = done.has(i) ? '✓ Día ' + (i + 1) : 'Día ' + (i + 1);
      }
    }
    function select(index, focus = false) {
      lessonIndex = index;
      remember();
      renderLesson();
      if (focus) {
        const title = id('wiki-lesson-title');
        title.focus({ preventScroll: true });
        title.scrollIntoView({ block: 'nearest' });
      }
    }
    function buildNav() {
      nav.replaceChildren(...lessons.map((lesson, i) => {
        const item = button('', 'wiki-day');
        item.append(el('span', '', 'Día ' + (i + 1)), el('strong', '', lesson.short));
        item.addEventListener('click', () => select(i, true));
        return item;
      }));
    }

    function renderLesson() {
      pause();
      const lesson = lessons[lessonIndex];
      for (const [i, item] of [...nav.children].entries()) {
        if (i === lessonIndex) item.setAttribute('aria-current', 'step');
        else item.removeAttribute('aria-current');
      }
      const copy = el('div', 'wiki-lesson-copy');
      const heading = el('h2', '', lesson.title);
      heading.id = 'wiki-lesson-title';
      heading.tabIndex = -1;
      const demos = el('a', 'wiki-dive wiki-demos-jump', 'Ver demos de producto ↓');
      demos.id = 'wiki-demos-jump';
      demos.href = '#wiki-study-media';
      demos.hidden = true;
      demos.addEventListener('click', event => {
        event.preventDefault();
        mediaPane.querySelector('summary')?.focus();
      });
      copy.append(el('span', 'wiki-lesson-day', 'Día ' + (lessonIndex + 1)), heading, el('p', '', lesson.aim), demos);
      const walkthrough = player(lesson);
      lessonPane.replaceChildren(copy, walkthrough.root, quiz(lesson));
      stopPlayback = walkthrough.pause;
      mediaKey = '';
      updateSources();
      updateProgress();
      const activeDay = nav.children[lessonIndex];
      if (activeDay.offsetLeft + activeDay.offsetWidth > nav.scrollLeft + nav.clientWidth || activeDay.offsetLeft < nav.scrollLeft) {
        nav.scrollLeft = activeDay.offsetLeft - 4;
      }
    }

    function quiz(lesson) {
      const group = el('fieldset', 'wiki-quiz');
      group.append(el('legend', '', 'Tu turno'), el('p', 'wiki-question', lesson.question));
      const options = el('div', 'wiki-quiz-options');
      const response = el('p', 'wiki-quiz-response');
      response.setAttribute('role', 'status');
      const next = button('Ir al día ' + (lessonIndex + 2), 'wiki-action wiki-action-primary');
      next.addEventListener('click', () => select(lessonIndex + 1, true));
      next.hidden = !done.has(lessonIndex) || lessonIndex === lessons.length - 1;
      for (const [label, correct, explanation] of lesson.answers) {
        const choice = button(label, 'wiki-choice');
        choice.setAttribute('aria-pressed', 'false');
        choice.addEventListener('click', () => {
          for (const peer of options.children) peer.setAttribute('aria-pressed', String(peer === choice));
          response.textContent = (correct ? 'Bien. ' : 'Vuelve a intentarlo. ') + explanation;
          response.dataset.correct = String(correct);
          if (!correct) return;
          done.add(lessonIndex);
          remember();
          updateProgress();
          next.hidden = lessonIndex === lessons.length - 1;
        });
        options.append(choice);
      }
      group.append(options, response, next);
      return group;
    }

    function player(lesson) {
      const root = el('section', 'wiki-player');
      const name = el('h3', '', lesson.scene);
      name.id = 'wiki-scene-title';
      root.setAttribute('aria-labelledby', name.id);
      const top = el('header', 'wiki-player-title');
      top.append(name, el('span', '', 'Simulación'));
      const stage = el('div', 'wiki-stage');
      const caption = el('div', 'wiki-scene-caption');
      caption.setAttribute('aria-live', 'polite');
      const play = button('▶ Reproducir', 'wiki-action wiki-action-primary');
      const timeline = el('progress', 'wiki-player-progress');
      timeline.max = lesson.frames.length * 4000;
      timeline.value = 0;
      timeline.setAttribute('aria-label', 'Progreso de la simulación');
      const controls = el('div', 'wiki-player-controls');
      controls.append(play, timeline);
      const steps = el('div', 'wiki-player-steps');
      steps.setAttribute('role', 'group');
      steps.setAttribute('aria-label', 'Pasos de la simulación');
      let offset = 0, previous = 0, frameIndex = -1, request = 0, motion = [];
      const stepButtons = lesson.frames.map((frame, i) => {
        const step = button(frame.lane, 'wiki-player-step');
        step.addEventListener('click', () => {
          offset = i * 4000;
          previous = 0;
          update(Boolean(request));
        });
        steps.append(step);
        return step;
      });
      function update(playing = false) {
        timeline.value = offset;
        const localTime = offset >= timeline.max ? 4000 : offset % 4000;
        stage.style.setProperty('--scene-progress', localTime / 4000);
        const index = Math.min(Math.floor(offset / 4000), lesson.frames.length - 1);
        if (index !== frameIndex) showFrame(index);
        for (const effect of motion) effect.currentTime = playing ? Math.min(localTime, 520) : 520;
      }

      function showFrame(index) {
        frameIndex = index;
        stepButtons.forEach((step, i) => {
          if (i === index) step.setAttribute('aria-current', 'step');
          else step.removeAttribute('aria-current');
        });
        const frame = lesson.frames[index];
        const art = el('div', 'wiki-scene-art');
        art.dataset.visual = frame.visual;
        const surface = el('div', 'wiki-scene-surface');
        surface.append(el('div', 'wiki-scene-module', frame.module), el('strong', '', frame.label));
        const rows = el('div', 'wiki-scene-rows');
        frame.rows.forEach(row => rows.append(el('div', 'wiki-scene-row', row)));
        surface.append(rows);
        art.append(surface);
        for (const effect of motion) effect.cancel();
        stage.replaceChildren(art);
        caption.replaceChildren(el('strong', '', frame.title), el('p', '', frame.detail));
        motion = reducedMotion.matches ? [] : [...rows.children].map((row, i) => {
          const effect = row.animate([{ opacity: .45, transform: 'translateY(7px)' }, { opacity: 1, transform: 'none' }],
            { duration: 300, delay: i * 100, easing: 'ease-out', fill: 'both' });
          effect.pause();
          return effect;
        });
      }
      function pause() {
        if (request) cancelAnimationFrame(request);
        request = 0;
        previous = 0;
        play.textContent = offset >= timeline.max ? '↻ Volver a reproducir' : '▶ Reproducir';
      }
      function tick(time) {
        if (previous) offset += Math.min(time - previous, 100);
        previous = time;
        offset = Math.min(offset, timeline.max);
        update(true);
        if (offset >= timeline.max || document.hidden || !root.getClientRects().length) pause();
        else request = requestAnimationFrame(tick);
      }
      play.addEventListener('click', () => {
        if (request) { pause(); return; }
        // Preserve manual step selection. Replaying a finished clip returns to the start.
        if (offset >= timeline.max) offset = 0;
        request = requestAnimationFrame(tick);
        play.textContent = 'Ⅱ Pausar';
      });
      if (reducedMotion.matches) stage.classList.add('wiki-stage-static');
      update();
      root.append(top, controls, stage, caption, steps);
      return { root, pause };

    }

    function updateSources() {
      const lesson = lessons[lessonIndex];
      const refs = lesson.sources.filter(([ref]) => sourceIds.has(ref));
      sourcesPane.replaceChildren(...refs.map(([ref, label]) => jump('guide-block-' + ref, label, 'wiki-study-source')));
      sourcesPane.parentElement.hidden = refs.length === 0;
      const clips = (lesson.videos ?? []).flatMap(chapter => clipsByChapter.get(chapter) ?? []);
      id('wiki-demos-jump').hidden = clips.length === 0;
      const signature = JSON.stringify(clips);
      if (mediaKey === signature) return;
      mediaKey = signature;
      mediaPane.hidden = !clips.length;
      for (const video of mediaPane.querySelectorAll('video')) video.pause();
      mediaPane.replaceChildren();
      if (!clips.length) return;
      const heading = el('h3', '', 'Demos de producto');
      const list = el('div', 'wiki-media-list');
      for (const clip of clips) {
        const fold = el('details', 'wiki-video-fold');
        const summary = el('summary', '', clip.title);
        fold.append(summary);
        let video;
        fold.addEventListener('toggle', () => {
          if (!fold.open) { video?.pause(); return; }
          for (const other of list.children) if (other !== fold) other.open = false;
          stopPlayback();
          if (video) return;
          video = el('video');
          video.controls = true;
          video.playsInline = true;
          video.preload = 'metadata';
          video.setAttribute('aria-label', clip.title);
          video.src = '/api/guides/wiki-video?id=' + encodeURIComponent(clip.id);
          const original = el('a', 'wiki-dive', 'Abrir original en Notion ↗');
          original.href = clip.url;
          original.target = '_blank';
          original.rel = 'noopener noreferrer';
          const failure = el('p', 'wiki-video-error', 'El video no está disponible aquí. Puedes verlo en el original de Notion.');
          failure.hidden = true;
          failure.setAttribute('role', 'status');
          video.addEventListener('error', () => { failure.hidden = false; });
          fold.append(video, failure, original);
        });
        list.append(fold);
      }
      mediaPane.append(heading, list);
    }

    function update(sections, allowedScope) {
      sourceIds = new Set();
      clipsByChapter = new Map();
      for (const section of sections) {
        const chapter = section.id.replace(/^guide-block-/, '');
        sourceIds.add(chapter);
        const clips = [];
        const collect = (blocks) => {
          for (const block of blocks) {
            sourceIds.add(block.id);
            if (block.type === 'video' && block.url?.startsWith('https://www.notion.so/') && block.url.endsWith('#' + block.id.replaceAll('-', ''))) {
              clips.push({ id: block.id, url: block.url, title: block.text.map(run => run.text).join('').trim() || 'Demo de producto' });
            }
            collect(block.children || []);
          }
        };
        collect(section.blocks);
        clipsByChapter.set(chapter, clips);
      }
      if (initialized && scope === allowedScope) { updateSources(); return; }
      initialized = true;
      scope = allowedScope || '';
      lessonIndex = 0;
      done = new Set();
      readProgress();
      buildNav();
      renderLesson();
    }
    function pause() {
      stopPlayback();
      for (const video of mediaPane.querySelectorAll('video')) video.pause();
    }
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    return { update, pause };
  };
})();
