window.onload = function () {
  const feedback = document.getElementById('feedback-form');
  if (feedback) {
    const status = document.getElementById('status');
    feedback.addEventListener('submit', function (event) {
      event.preventDefault();
      status.textContent = 'Форма заполнена.';
    });
    feedback.addEventListener('reset', function () {
      status.textContent = '';
    });
    return;
  }

  const mapElement = document.getElementById('campus-map');
  if (window.ol) {
    const campus = ol.proj.fromLonLat([37.649247, 55.754097]);
    new ol.Map({
      target: mapElement,
      layers: [
        new ol.layer.Tile({source: new ol.source.OSM()}),
        new ol.layer.Vector({
          source: new ol.source.Vector({
            features: [new ol.Feature(new ol.geom.Point(campus))]
          })
        })
      ],
      view: new ol.View({center: campus, zoom: 16})
    });
  } else {
    mapElement.textContent = 'Карта пока не загрузилась. Можно открыть её по ссылке ниже.';
  }

  const chat = document.getElementById('chat-form');
  const messages = document.getElementById('chat-messages');
  const input = document.getElementById('chat-message');
  const voiceButton = document.getElementById('voice-button');
  const voiceStatus = document.getElementById('voice-status');

  const topics = [
    {
      words: ['учеб', 'учусь', 'заняти', 'вшэ'],
      replies: ['На веб-программировании мы начали с HTML и CSS.', 'Пример моего расписания есть в таблице выше.']
    },
    {
      words: ['корпус', 'кампус', 'адрес', 'карт', 'покров'],
      replies: ['Корпус находится на Покровском бульваре, 11.', 'Я отметил Покровку на карте выше.']
    },
    {
      words: ['сайт', 'html', 'css', 'javascript', 'форма'],
      replies: ['У сайта две страницы: главная и обратная связь.', 'Форму можно попробовать на странице «Обратная связь».']
    }
  ];

  function addMessage(author, content) {
    const item = document.createElement('li');
    const name = document.createElement('strong');
    name.textContent = author + ': ';
    item.append(name, content);
    messages.append(item);
    messages.scrollTop = messages.scrollHeight;
  }

  chat.addEventListener('submit', function (event) {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) return;

    addMessage('Ты', text);
    input.value = '';
    const lowerText = text.toLowerCase().replace(/ё/g, 'е');
    const topic = topics.find(function (topic) {
      return topic.words.some(function (word) {
        return lowerText.includes(word);
      });
    });
    const reply = topic
      ? topic.replies[Math.floor(Math.random() * topic.replies.length)]
      : 'Спроси меня про учёбу, корпус или сайт.';
    addMessage('Автор', reply);
    input.focus();
  });

  let recorder;
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
    voiceButton.disabled = true;
    voiceStatus.textContent = 'В этом браузере запись недоступна. Открой страницу по HTTPS.';
  }

  voiceButton.addEventListener('click', async function () {
    voiceButton.disabled = true;
    if (recorder?.state === 'recording') {
      recorder.stop();
      return;
    }

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({audio: true});
      recorder = new MediaRecorder(stream);
      const parts = [];
      let recordingFailed = false;
      recorder.addEventListener('dataavailable', function (event) {
        if (event.data.size) parts.push(event.data);
      });
      recorder.addEventListener('error', function () {
        recordingFailed = true;
      });
      recorder.addEventListener('stop', function () {
        stream.getTracks().forEach(function (track) { track.stop(); });
        voiceButton.disabled = false;
        voiceButton.textContent = 'Записать голосовое';
        if (recordingFailed || !parts.length) {
          voiceStatus.textContent = 'Запись не получилась. Попробуй ещё раз.';
          return;
        }

        const recording = new Blob(parts, {type: recorder.mimeType || parts[0].type});
        const audio = document.createElement('audio');
        audio.controls = true;
        audio.setAttribute('aria-label', 'Твоё голосовое сообщение');
        audio.src = URL.createObjectURL(recording);
        addMessage('Ты', audio);
        voiceStatus.textContent = 'Голосовое сообщение добавлено в чат.';
      });
      recorder.start();
      voiceButton.textContent = 'Остановить и отправить';
      voiceStatus.textContent = 'Идёт запись…';
      voiceButton.disabled = false;
    } catch (error) {
      if (stream) stream.getTracks().forEach(function (track) { track.stop(); });
      voiceButton.disabled = false;
      voiceStatus.textContent = 'Не удалось включить микрофон. Проверь разрешение в браузере.';
    }
  });

  document.getElementById('chat-controls').disabled = false;
};
