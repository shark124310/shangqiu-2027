(() => {
  const $ = id => document.getElementById(id);
  const target = Date.parse('2027-01-01T00:00:00+08:00');
  const fields = document.querySelectorAll('.timer b');
  let last, timer;
  function tick() {
    clearTimeout(timer);
    const left = target - Date.now();
    const seconds = Math.max(0, Math.ceil(left / 1000));
    if (last !== seconds) {
      $('countdown').hidden = !seconds;
      $('midnight').hidden = !!seconds;
      if (seconds) {
        const units = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24,
          Math.floor(seconds / 60) % 60, seconds % 60];
        fields.forEach((field, i) => {
          const value = String(units[i]).padStart(2,'0');
          if (field.textContent !== value) field.textContent = value;
        });
      } else {
        if (last > 0) document.querySelector('dialog').close();
        window.dispatchEvent(new Event('celebrate'));
      }
      last = seconds;
    }
    if (seconds) timer = setTimeout(tick, (left - 1) % 1000 + 1);
  }
  tick();
  window.addEventListener('pageshow', tick);
  document.addEventListener('visibilitychange', tick);

  const letters = [
    ['烟火可亲','愿新的一年，有人陪你看零点的烟花，也有人陪你吃清晨的第一碗热面。日子慢慢过，喜欢的人常常见。'],
    ['好事在路上','有些好消息走得慢了一点。愿它们在今年春天，趁你推开窗透气的时候，和第一阵花香一起到来。'],
    ['常有小欢喜','愿你买到的橘子总是甜的，赶到车站刚好有座，随手拍下的晚霞，恰好有人也抬头看见。'],
    ['去见想见的人','愿我们说过的每一句“改天见”，今年都有了具体的日期。就从一顿热气腾腾的晚饭开始吧。'],
    ['岁岁安然','愿家里的那盏灯一直暖，电话那头的声音一直有精神。愿你和你惦记的人，平安健康，睡得香甜。'],
    ['勇敢出发','愿今年的你，终于坐上那趟惦记了很久的列车。窗外有山有海，行李里装得下半路遇见的惊喜。'],
    ['慢慢也很好','把去年没做完的事先放一晚吧。新年的第一天，愿你睡到自然醒，在阳光里慢慢吃一顿早饭。'],
    ['心愿开花','那些你没说出口、却悄悄为之努力的心愿，我都想替你许一遍。愿今年有一天，你笑着说，真的做到了。'],
    ['被温柔接住','愿你开心时，有人听你把一件小事讲上三遍。难过时，也有人安安静静坐在你身边，陪你等雨停。'],
    ['闪闪发光','烟花只亮一会儿，可你认真生活的样子，已经照亮过很多个平凡的日子。新的一年，也记得为自己鼓掌。'],
    ['四季有约','春天去看花，盛夏去听海，秋天捡一片喜欢的落叶。等冬天再来，我们就带着这一年的故事，一起看烟花。'],
    ['写给明年的你','等到下次跨年，愿你翻开这一年的相册，发现留下最多的，是自己笑起来的样子。新年快乐呀！']
  ];
  const dialog = document.querySelector('dialog');
  let pair;
  function drawPair() {
    const pool = letters.slice();
    const pick = () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    return [pick(), pick()];
  }
  function showLetter(index) {
    [$('topic').textContent, $('message').textContent] = pair[index];
    $('position').textContent = index === 0 ? '第一封 · 共两封' : '第二封 · 共两封';
    $('another').hidden = index === 1;
    $('finish').hidden = index === 0;
    dialog.scrollTop = 0;
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      $('letter').getAnimations().forEach(animation => animation.cancel());
      $('letter').animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],
        {duration:360,easing:'ease-out'});
    }
  }
  $('open').onclick = () => {
    pair = drawPair();
    showLetter(0);
    dialog.showModal();
    $('another').focus({preventScroll:true});
  };
  $('another').onclick = () => {
    showLetter(1);
    $('finish').focus({preventScroll:true});
  };
  $('finish').onclick = $('close').onclick = () => dialog.close();
  dialog.onclick = event => {
    if(event.target === dialog) dialog.close();
  };
  const full = $('fullscreen');
  full.hidden = !document.fullscreenEnabled;
  full.onclick = async () => {
    try {
      if(document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { full.hidden = true; }
  };
  document.onfullscreenchange = () => {
    full.setAttribute('aria-pressed',!!document.fullscreenElement);
    full.ariaLabel = full.title = document.fullscreenElement ? '退出全屏' : '全屏观看';
  };
})();
