'use client';

export default function DreamResult({ content, isLoading }: {
  content: string | null;
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div className="w-full max-w-2xl mx-auto">
        <div className="bg-white/70 backdrop-blur rounded-2xl p-8 shadow-lg border border-amber-100">
          <div className="flex flex-col items-center gap-4">
            <div className="relative w-16 h-16">
              <div className="absolute inset-0 rounded-full border-4 border-amber-100"></div>
              <div className="absolute inset-0 rounded-full border-4 border-amber-400 border-t-transparent animate-spin"></div>
            </div>
            <div className="text-center space-y-2">
              <p className="text-lg text-amber-700 font-medium animate-pulse">
                周公正为您解析梦境...
              </p>
              <p className="text-sm text-gray-400">请稍候</p>
            </div>
          </div>
          {/* 骨架屏 */}
          <div className="mt-6 space-y-4 animate-pulse">
            <div className="h-4 bg-amber-50 rounded w-full"></div>
            <div className="h-4 bg-amber-50 rounded w-5/6"></div>
            <div className="h-4 bg-amber-50 rounded w-4/6"></div>
            <div className="h-px bg-amber-100 my-4"></div>
            <div className="h-4 bg-amber-50 rounded w-full"></div>
            <div className="h-4 bg-amber-50 rounded w-3/4"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!content) return null;

  // 解析内容，按段落分割
  const sections = parseSections(content);

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="bg-white/70 backdrop-blur rounded-2xl p-6 sm:p-8 shadow-lg border border-amber-100">
        <h2 className="text-xl sm:text-2xl font-bold text-amber-800 text-center mb-6 pb-4 border-b border-amber-100">
          🌙 梦境解读
        </h2>
        <div className="space-y-5">
          {sections.map((section, index) => (
            <div key={index}>
              <h3 className="text-base sm:text-lg font-semibold text-amber-700 mb-2 flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-amber-100 flex items-center justify-center text-xs text-amber-600">
                  {index + 1}
                </span>
                {section.title}
              </h3>
              <div className="text-gray-600 leading-relaxed pl-8 whitespace-pre-wrap text-sm sm:text-base">
                {section.body}
              </div>
            </div>
          ))}
        </div>
        {/* 免责声明 */}
        {content.includes('免责声明') && (
          <div className="mt-6 pt-4 border-t border-amber-100">
            <p className="text-xs text-gray-400 leading-relaxed">
              {content.slice(content.indexOf('【免责声明'))}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

interface Section {
  title: string;
  body: string;
}

function parseSections(content: string): Section[] {
  // 去掉免责声明部分
  const mainContent = content.split('【免责声明')[0];

  // 尝试按标题分割
  const patterns = [
    /^一[、．.]\s*(.+)$/m,
    /^二[、．.]\s*(.+)$/m,
    /^三[、．.]\s*(.+)$/m,
    /^四[、．.]\s*(.+)$/m,
    /^五[、．.]\s*(.+)$/m,
  ];

  const titles = ['一', '二', '三', '四', '五'];
  const sections: Section[] = [];
  let currentTitle = '';
  let currentBody = '';

  const lines = mainContent.split('\n');

  for (const line of lines) {
    let matched = false;
    for (let i = 0; i < titles.length; i++) {
      if (new RegExp(`^${titles[i]}[、．.]\s*`).test(line)) {
        if (currentTitle) {
          sections.push({ title: currentTitle, body: currentBody.trim() });
        }
        currentTitle = line.replace(new RegExp(`^${titles[i]}[、．.]\s*`), '');
        currentBody = '';
        matched = true;
        break;
      }
    }
    if (!matched) {
      currentBody += line + '\n';
    }
  }

  if (currentTitle) {
    sections.push({ title: currentTitle, body: currentBody.trim() });
  }

  // 如果没解析出结构，返回整体内容
  if (sections.length === 0) {
    return [{ title: '梦境解读', body: mainContent.trim() }];
  }

  return sections;
}
