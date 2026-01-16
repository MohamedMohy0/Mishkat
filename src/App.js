import React, { useState, useEffect } from 'react';
// استيراد المكتبة
import toast, { Toaster } from 'react-hot-toast';

const ShariaResearchPlatform = () => {
  // --- الدوال المساعدة ---
  const normalizeArabic = (text) => {
    if (!text) return "";
    return text
      .replace(/[\u064B-\u0652]/g, "") 
      .replace(/[أإآ]/g, "ا")           
      .replace(/ة/g, "ه")               
      .replace(/ى/g, "ي")               
      .trim();
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    // استبدال alert بـ toast
    toast.success("تم نسخ النص بالتنسيق الكامل", {
      style: { border: '1px solid #1a3021', padding: '16px', color: '#1a3021', background: '#f9f7f2' },
      iconTheme: { primary: '#c5a358', secondary: '#FFFAEE' },
    });
  };

  const hadithBooks = [
    { id: 'ara-bukhari', name: 'صحيح البخاري' },
    { id: 'ara-muslim', name: 'صحيح مسلم' },
    { id: 'ara-ibnmajah', name: 'سنن ابن ماجه' },
    { id: 'ara-abudawud', name: 'سنن أبي داود' },
    { id: 'ara-tirmidhi', name: 'سنن الترمذي' },
    { id: 'ara-nasai', name: 'سنن النسائي' },
  ];

  // --- States النظام ---
  const [activeTab, setActiveTab] = useState('quran');
  const [notebook, setNotebook] = useState(() => {
    const saved = localStorage.getItem('research_notebook');
    return saved ? JSON.parse(saved) : [];
  });
  const [manualNote, setManualNote] = useState(() => {
    return localStorage.getItem('manual_note') || "";
  });

  // --- States القرآن ---
  const [surahs, setSurahs] = useState([]);
  const [selectedSurah, setSelectedSurah] = useState(1);
  const [maxAyahs, setMaxAyahs] = useState(7);
  const [selectedAyah, setSelectedAyah] = useState(1);
  const [quranResult, setQuranResult] = useState(null);
  const [tafsirResult, setTafsirResult] = useState("");
  const [loadingQuran, setLoadingQuran] = useState(false);

  // --- States السنة ---
  const [selectedBook, setSelectedBook] = useState(hadithBooks[0].id);
  const [hadithQuery, setHadithQuery] = useState("");
  const [hadithResults, setHadithResults] = useState([]);
  const [loadingHadith, setLoadingHadith] = useState(false);
  const [hadithCache, setHadithCache] = useState({});

  // --- States المراجع ---
  const [citation, setCitation] = useState({ author: '', book: '', publisher: '', year: '', page: '', edition: '' });
  const [formattedCitation, setFormattedCitation] = useState("");

  useEffect(() => {
    fetch("https://api.alquran.cloud/v1/surah")
      .then(res => res.json())
      .then(data => setSurahs(data.data))
      .catch(err => console.error(err));
  }, []);

  useEffect(() => {
    localStorage.setItem('research_notebook', JSON.stringify(notebook));
    localStorage.setItem('manual_note', manualNote);
  }, [notebook, manualNote]);

  const handleSurahChange = (e) => {
    const surahId = parseInt(e.target.value);
    setSelectedSurah(surahId);
    const s = surahs.find(x => x.number === surahId);
    if (s) { setMaxAyahs(s.numberOfAyahs); setSelectedAyah(1); }
  };

  const addToNotebook = (text) => {
    if (!text) return;
    setNotebook([...notebook, { id: Date.now(), content: text }]);
    // استبدال alert بـ toast
    toast.success("تمت الإضافة للمسودة");
  };

  const fetchAyahAndTafsir = async () => {
    setLoadingQuran(true);
    try {
      const [ayahRes, tafsirRes] = await Promise.all([
        fetch(`https://api.alquran.cloud/v1/ayah/${selectedSurah}:${selectedAyah}/ar.quran-simple`),
        fetch(`https://api.alquran.cloud/v1/ayah/${selectedSurah}:${selectedAyah}/ar.muyassar`)
      ]);
      const ayahData = await ayahRes.json();
      const tafsirData = await tafsirRes.json();
      setQuranResult(ayahData.data);
      setTafsirResult(tafsirData.data.text);
    } catch (err) { 
        toast.error("خطأ في الاتصال بمصدر القرآن"); 
    }
    setLoadingQuran(false);
  };

  const searchHadith = async () => {
    if (!hadithQuery) return;
    setLoadingHadith(true);
    try {
      let currentBookData = hadithCache[selectedBook];
      if (!currentBookData) {
        const res = await fetch(`https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/${selectedBook}.json`);
        const json = await res.json();
        currentBookData = json.hadiths;
        setHadithCache(prev => ({ ...prev, [selectedBook]: currentBookData }));
      }
      const queryNormalized = normalizeArabic(hadithQuery);
      const results = currentBookData.filter(h => normalizeArabic(h.text).includes(queryNormalized)).slice(0, 15);
      
      if(results.length === 0) toast.error("لم يتم العثور على نتائج");
      setHadithResults(results);
    } catch (err) { 
        toast.error("خطأ في جلب بيانات الحديث"); 
    }
    setLoadingHadith(false);
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-right font-serif pb-20" dir="rtl">
      {/* مكون التنبيهات العلوي */}
      <Toaster position="top-center" reverseOrder={false} />

      {/* Header */}
      <header className="bg-[#1a3021] text-[#e2d8b9] py-10 shadow-xl border-b-4 border-[#c5a358] text-center">
        <h1 className="text-4xl font-bold mb-6 tracking-widest"> مِشكاة الباحث</h1>
        <div className="flex flex-wrap justify-center gap-1 max-w-4xl mx-auto px-4">
          {[
            { id: 'quran', label: 'الباحث القرآني', icon: '📖' },
            { id: 'hadith', label: 'السنة النبوية', icon: '📜' },
            { id: 'cite', label: 'توثيق المراجع', icon: '📝' },
            { id: 'doc', label: 'المستند والتصدير', icon: '💾' }
          ].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex-1 min-w-[120px] flex items-center justify-center gap-2 py-4 rounded-t-xl font-bold transition-all ${activeTab === tab.id ? 'bg-[#FDFBF7] text-[#1a3021] border-t-2 border-[#c5a358]' : 'bg-[#264230] text-[#e2d8b9] hover:bg-[#2d4d38]'}`}>
              <span>{tab.icon}</span> {tab.label}
            </button>
          ))}
        </div>
      </header>

      <main className="p-6 md:p-12 max-w-4xl mx-auto w-full">
        {/* قرآن */}
        {activeTab === 'quran' && (
          <div className="bg-white p-8 rounded-b-2xl shadow-xl border-x border-b border-[#e2d8b9]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div>
                <label className="block text-sm font-bold text-[#1a3021] mb-2">اختر السورة:</label>
                <select className="w-full p-4 bg-[#f9f7f2] border border-[#e2d8b9] rounded-xl outline-none" value={selectedSurah} onChange={handleSurahChange}>
                  {surahs.map(s => <option key={s.number} value={s.number}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-[#1a3021] mb-2">رقم الآية:</label>
                <select className="w-full p-4 bg-[#f9f7f2] border border-[#e2d8b9] rounded-xl outline-none" value={selectedAyah} onChange={(e) => setSelectedAyah(e.target.value)}>
                  {[...Array(maxAyahs)].map((_, i) => <option key={i+1} value={i+1}>الآية {i+1}</option>)}
                </select>
              </div>
            </div>
            <button onClick={fetchAyahAndTafsir} disabled={loadingQuran} className="w-full bg-[#1a3021] text-[#e2d8b9] py-4 rounded-xl font-bold text-xl mb-8">
              {loadingQuran ? "جاري جلب الآية..." : "عرض الآية وتفسيرها"}
            </button>
            {quranResult && (
              <div className="space-y-6">
                <div className="p-10 bg-[#f9f7f2] border-2 border-double border-[#c5a358] rounded-2xl text-center">
                  <p className="text-3xl font-serif leading-loose text-[#1a3021] mb-4">{quranResult.text}</p>
                  <span className="text-[#c5a358] font-bold">[ {quranResult.surah.name} : {quranResult.numberInSurah} ]</span>
                </div>
                <div className="p-6 bg-white border-r-4 border-[#1a3021] shadow-sm rounded-l-xl italic text-gray-700">{tafsirResult}</div>
                <div className="flex gap-4 justify-center">
                  <button onClick={() => {
                    const fullText = `قال الله تعالى: { ${quranResult.text} } [سورة ${quranResult.surah.name}: آية ${quranResult.numberInSurah}]`;
                    copyToClipboard(fullText);
                  }} className="bg-gray-100 text-[#1a3021] px-8 py-3 rounded-full font-bold border hover:bg-gray-200 transition">📋 نسخ بالتنسيق</button>
                  <button onClick={() => addToNotebook(`قال الله تعالى: { ${quranResult.text} } [سورة ${quranResult.surah.name}: آية ${quranResult.numberInSurah}]\nتفسير: ${tafsirResult}`)} className="bg-[#c5a358] text-[#1a3021] px-8 py-3 rounded-full font-bold hover:bg-[#d4b572] transition shadow-md">+ حفظ للمسودة</button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* سنة */}
        {activeTab === 'hadith' && (
          <div className="bg-white p-8 rounded-b-2xl shadow-xl border-x border-b border-[#e2d8b9]">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <select className="p-4 bg-[#f9f7f2] border border-[#e2d8b9] rounded-xl outline-none" value={selectedBook} onChange={(e) => setSelectedBook(e.target.value)}>
                {hadithBooks.map(book => <option key={book.id} value={book.id}>{book.name}</option>)}
              </select>
              <div className="md:col-span-2 flex gap-2">
                <input type="text" placeholder="اكتب كلمة البحث..." className="flex-1 p-4 bg-[#f9f7f2] border border-[#e2d8b9] rounded-xl outline-none" value={hadithQuery} onChange={(e) => setHadithQuery(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && searchHadith()}/>
                <button onClick={searchHadith} className="bg-[#1a3021] text-[#e2d8b9] px-6 rounded-xl font-bold">بحث</button>
              </div>
            </div>
            {loadingHadith ? <p className="text-center py-10">جاري التحميل...</p> : (
              <div className="space-y-6 max-h-[600px] overflow-y-auto p-2">
                {hadithResults.map((h, idx) => (
                  <div key={idx} className="p-6 bg-[#f9f7f2] border-r-4 border-[#1a3021] rounded-l-xl shadow-sm">
                    <p className="text-xl leading-relaxed text-[#1a3021] mb-4 font-serif">{h.text}</p>
                    <div className="flex gap-3">
                      <button onClick={() => {
                        const fullHadith = `"${h.text}"\n[المصدر: ${hadithBooks.find(b => b.id === selectedBook)?.name} | رقم: ${h.hadithnumber}]`;
                        copyToClipboard(fullHadith);
                      }} className="text-xs bg-white border px-3 py-1 rounded-lg">📋 نسخ بالتنسيق</button>
                      <button onClick={() => addToNotebook(`"${h.text}"\n[المصدر: ${hadithBooks.find(b => b.id === selectedBook)?.name} | رقم: ${h.hadithnumber}]`)} className="text-xs bg-white border border-[#c5a358] text-[#1a3021] px-3 py-1 rounded-lg font-bold">+ حفظ</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* توثيق */}
        {activeTab === 'cite' && (
          <div className="bg-white p-8 rounded-b-2xl shadow-xl border-x border-b border-[#e2d8b9]">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <input placeholder="اسم المؤلف" className="p-4 bg-[#f9f7f2] border border-[#e2d8b9] rounded-xl outline-none" onChange={e => setCitation({...citation, author: e.target.value})} />
              <input placeholder="عنوان الكتاب" className="p-4 bg-[#f9f7f2] border border-[#e2d8b9] rounded-xl outline-none" onChange={e => setCitation({...citation, book: e.target.value})} />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <input placeholder="دار النشر" className="p-3 bg-[#f9f7f2] border rounded-lg" onChange={e => setCitation({...citation, publisher: e.target.value})} />
              <input placeholder="الطبعة" className="p-3 bg-[#f9f7f2] border rounded-lg" onChange={e => setCitation({...citation, edition: e.target.value})} />
              <input placeholder="السنة" className="p-3 bg-[#f9f7f2] border rounded-lg" onChange={e => setCitation({...citation, year: e.target.value})} />
              <input placeholder="الصفحة" className="p-3 bg-[#f9f7f2] border rounded-lg" onChange={e => setCitation({...citation, page: e.target.value})} />
            </div>
            <button onClick={() => {
              const { author, book, publisher, year, page, edition } = citation;
              if (!author || !book) return toast.error("يرجى إكمال البيانات الأساسية");
              setFormattedCitation(`${author}، ${book}، ${publisher || 'د.ن'}، ${edition ? 'ط'+edition : 'د.ط'}، ${year || 'د.ت'}، ص ${page || '0'}.`);
            }} className="w-full bg-[#1a3021] text-[#e2d8b9] py-4 rounded-xl font-bold shadow-md">توليد التوثيق</button>
            {formattedCitation && (
              <div className="mt-8 p-6 bg-[#f9f7f2] border border-dashed border-[#c5a358] text-center">
                <p className="text-xl mb-4">{formattedCitation}</p>
                <div className="flex gap-4 justify-center">
                   <button onClick={() => copyToClipboard(formattedCitation)} className="bg-white border px-6 py-2 rounded-full text-sm">📋 نسخ المرجع</button>
                   <button onClick={() => addToNotebook(formattedCitation)} className="bg-[#c5a358] text-[#1a3021] px-6 py-2 rounded-full font-bold text-sm">+ حفظ للمسودة</button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* مستند */}
        {activeTab === 'doc' && (
          <div className="bg-white p-8 rounded-b-2xl shadow-xl border-x border-b border-[#e2d8b9]">
            <div className="flex justify-between items-center mb-8 border-b pb-6">
              <h3 className="text-2xl font-bold text-[#1a3021]">مجلد البحث المجمع</h3>
              <div className="flex gap-2">
                <button onClick={() => {
                  setNotebook([]);
                  toast("تم إفراغ المسودة", { icon: '🗑️' });
                }} className="bg-red-50 text-red-600 px-4 py-3 rounded-xl text-sm">مسح</button>
                <button onClick={() => {
                  const header = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40' lang='ar' dir='rtl'><head><meta charset='utf-8'></head><body style='font-family:Arial; direction:rtl; text-align:right;'>`;
                  let body = "<h2>المسودة البحثية</h2><hr/>";
                  notebook.forEach(item => body += `<p style='border-right:4px solid #c5a358; padding-right:10px;'>${item.content.replace(/\n/g, '<br>')}</p>`);
                  body += `<h3>ملاحظات إضافية:</h3><p>${manualNote.replace(/\n/g, '<br>')}</p>`;
                  const blob = new Blob(['\ufeff', header + body + "</body></html>"], { type: 'application/msword' });
                  const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = "بحث_شرعي.doc"; link.click();
                  toast.success("بدأ تحميل المستند");
                }} className="bg-[#1a3021] text-[#e2d8b9] px-8 py-3 rounded-xl font-bold shadow-lg">تصدير Word 📄</button>
              </div>
            </div>
            <div className="space-y-4 mb-10 max-h-[500px] overflow-y-auto p-2">
              {notebook.map((item) => (
                <div key={item.id} className="p-5 bg-[#F9F7F2] border-r-4 border-[#c5a358] relative group shadow-sm">
                  <button onClick={() => {
                    setNotebook(notebook.filter(n => n.id !== item.id));
                    toast.error("تم الحذف من المسودة");
                  }} className="absolute left-3 top-3 text-red-400 opacity-0 group-hover:opacity-100 transition">✕</button>
                  <p className="text-[#1a3021] leading-relaxed text-sm whitespace-pre-line">{item.content}</p>
                </div>
              ))}
            </div>
            <textarea className="w-full h-40 p-6 bg-[#fffdfa] border border-[#e2d8b9] rounded-2xl outline-none" placeholder="اكتب ملاحظاتك الشخصية..." value={manualNote} onChange={(e) => setManualNote(e.target.value)} />
          </div>
        )}
      </main>
    </div>
  );
};

export default ShariaResearchPlatform;