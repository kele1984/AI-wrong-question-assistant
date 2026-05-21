import { useState, useRef } from 'react';
import { AddWrongQuestionInput, SUBJECTS } from '../types';
import { analyzeQuestion, ocrImageDetailed, analyzeWithImage } from '../services/aiAnalyzer';
import AnalysisResult from '../components/AnalysisResult';
import { useAppStore } from '../store';
import '../components/QuestionInput/QuestionInput.css';

function AddQuestionPage() {
  const { addQuestion } = useAppStore();

  const [formData, setFormData] = useState<AddWrongQuestionInput>({
    subject: 'math',
    questionText: '',
    wrongAnswer: '',
    source: '',
  });

  const [images, setImages] = useState<{ dataUrl: string; fileName: string }[]>([]);
  const [isOcrLoading, setIsOcrLoading] = useState(false);
  const [ocrStatus, setOcrStatus] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisMode, setAnalysisMode] = useState<'text' | 'image'>('text');
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [saved, setSaved] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/')) return;

      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result as string;
        setImages((prev) => [...prev, { dataUrl, fileName: file.name }]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const runOcr = async () => {
    if (images.length === 0) {
      alert('请先上传题目图片');
      return '';
    }
    setIsOcrLoading(true);
    setOcrStatus('正在准备 OCR...');
    try {
      const ocrResult = await ocrImageDetailed(images[0].dataUrl, (status, progress) => {
        const percent = Math.round(progress * 100);
        setOcrStatus(percent > 0 ? `OCR 识别中 ${percent}%` : `OCR 识别中：${status}`);
      });
      const extractedText = ocrResult.text;
      if (!extractedText) {
        alert('没有识别到文字，请换一张更清晰的图片或手动输入题目文本');
        return '';
      }
      setFormData((prev) => ({
        ...prev,
        questionText: extractedText,
        wrongAnswer: prev.wrongAnswer || ocrResult.wrongAnswer || '',
      }));
      setOcrStatus('OCR 识别完成');
      return extractedText;
    } catch (err) {
      console.error('OCR 识别失败:', err);
      alert('OCR 识别失败，请检查图片是否清晰，或稍后重试');
      setOcrStatus('OCR 识别失败');
      return '';
    } finally {
      setIsOcrLoading(false);
    }
  };

  const handleOcr = async () => {
    await runOcr();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAnalyzing(true);
    setAnalysisResult(null);
    setSaved(false);

    try {
      if (analysisMode === 'image' && images.length > 0) {
        const questionText = formData.questionText.trim() || await runOcr();
        const result = questionText
          ? await analyzeQuestion(formData.subject, questionText, formData.wrongAnswer)
          : await analyzeWithImage(formData.subject, images[0].dataUrl, formData.wrongAnswer);
        setAnalysisResult(result);
      } else {
        const result = await analyzeQuestion(
          formData.subject,
          formData.questionText,
          formData.wrongAnswer
        );
        setAnalysisResult(result);
      }
    } catch (err) {
      console.error('分析失败:', err);
      alert('分析失败，请检查网络或稍后重试');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSave = () => {
    if (!analysisResult) return;

    addQuestion({
      subject: formData.subject,
      questionText: formData.questionText,
      questionImages: images.map((img) => img.dataUrl),
      wrongAnswer: formData.wrongAnswer,
      correctAnswer: analysisResult.correctAnswer,
      source: formData.source,
      errorType: analysisResult.errorType,
      errorDetail: analysisResult.errorDetail,
      knowledgePoints: analysisResult.knowledgePoints,
      difficulty: analysisResult.difficulty,
      solutionSteps: analysisResult.solutionSteps,
      tips: analysisResult.tips,
      textbookId: analysisResult.textbookId,
      chapterPath: analysisResult.chapterPath,
      chapterTitle: analysisResult.chapterTitle,
      mappingConfidence: analysisResult.mappingConfidence,
      similarQuestions: analysisResult.similarQuestions,
      reviewStage: 0,
      reviewCount: 0,
    });

    setSaved(true);
    setTimeout(() => {
      setFormData({ subject: 'math', questionText: '', wrongAnswer: '', source: '' });
      setImages([]);
      setAnalysisResult(null);
      setAnalysisMode('text');
      setSaved(false);
    }, 1500);
  };

  return (
    <div className="page-container">
      <div className="question-input-form">
        <h2>录入错题</h2>

        {/* 分析模式选择 */}
        <div style={{
          display: 'flex',
          gap: '12px',
          marginBottom: '24px',
          background: '#f3f4f6',
          borderRadius: '10px',
          padding: '6px',
        }}>
          <button
            onClick={() => setAnalysisMode('text')}
            style={{
              flex: 1,
              padding: '10px 16px',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: analysisMode === 'text' ? 'bold' : 'normal',
              background: analysisMode === 'text' ? 'white' : 'transparent',
              boxShadow: analysisMode === 'text' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
              color: analysisMode === 'text' ? '#3b82f6' : '#6b7280',
              transition: 'all 0.2s',
            }}
          >
            📝 文字录入
          </button>
          <button
            onClick={() => setAnalysisMode('image')}
            style={{
              flex: 1,
              padding: '10px 16px',
              border: 'none',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: analysisMode === 'image' ? 'bold' : 'normal',
              background: analysisMode === 'image' ? 'white' : 'transparent',
              boxShadow: analysisMode === 'image' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
              color: analysisMode === 'image' ? '#3b82f6' : '#6b7280',
              transition: 'all 0.2s',
            }}
          >
            📷 拍照录入
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="subject">学科</label>
            <select
              id="subject"
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              disabled={isAnalyzing || isOcrLoading}
            >
              {SUBJECTS.map((subject) => (
                <option key={subject.value} value={subject.value}>
                  {subject.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="source">来源（可选）</label>
            <input
              id="source"
              type="text"
              value={formData.source}
              onChange={(e) => setFormData({ ...formData, source: e.target.value })}
              placeholder="例如：2025年期末试卷"
              disabled={isAnalyzing || isOcrLoading}
            />
          </div>

          {analysisMode === 'image' && (
            <div className="form-group">
              <label>上传题目图片</label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageSelect}
                style={{ display: 'none' }}
              />

              <div
                onClick={() => fileInputRef.current?.click()}
                style={{
                  border: '2px dashed #d1d5db',
                  borderRadius: '12px',
                  padding: '40px 20px',
                  textAlign: 'center',
                  cursor: 'pointer',
                  background: '#f9fafb',
                  transition: 'border-color 0.2s',
                  marginBottom: '12px',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#3b82f6')}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#d1d5db')}
              >
                <div style={{ fontSize: '48px', marginBottom: '12px' }}>📸</div>
                <div style={{ color: '#374151', fontWeight: 'bold', marginBottom: '4px' }}>
                  点击选择图片
                </div>
                <div style={{ color: '#9ca3af', fontSize: '13px' }}>
                  支持 JPG、PNG 格式，可多选
                </div>
              </div>

              {images.length > 0 && (
                <div>
                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginBottom: '12px' }}>
                    {images.map((img, i) => (
                      <div key={i} style={{ position: 'relative', display: 'inline-block' }}>
                        <img
                          src={img.dataUrl}
                          alt={img.fileName}
                          style={{
                            height: '120px',
                            borderRadius: '8px',
                            objectFit: 'cover',
                            border: '1px solid #e5e7eb',
                          }}
                        />
                        <button
                          onClick={() => removeImage(i)}
                          style={{
                            position: 'absolute',
                            top: '-8px',
                            right: '-8px',
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            background: '#ef4444',
                            color: 'white',
                            border: 'none',
                            cursor: 'pointer',
                            fontSize: '14px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
                    <button
                      type="button"
                      onClick={handleOcr}
                      disabled={isOcrLoading}
                      style={{
                        flex: 1,
                        padding: '12px',
                        background: isOcrLoading ? '#93c5fd' : '#8b5cf6',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        cursor: isOcrLoading ? 'not-allowed' : 'pointer',
                        fontSize: '14px',
                        fontWeight: 'bold',
                      }}
                    >
                      {isOcrLoading ? '🔍 识别中...' : '🔍 OCR 识别文字'}
                    </button>
                  </div>
                  {ocrStatus && (
                    <div style={{ color: '#6b7280', fontSize: '13px', marginBottom: '12px' }}>
                      {ocrStatus}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="questionText">
              {analysisMode === 'image' ? '题目文本（OCR识别后自动填入）' : '题目文本'}
            </label>
            <textarea
              id="questionText"
              value={formData.questionText}
              onChange={(e) => setFormData({ ...formData, questionText: e.target.value })}
              placeholder={
                analysisMode === 'image'
                  ? 'OCR识别后会自动填入，你也可以手动编辑...'
                  : '请输入题目内容...'
              }
              disabled={isAnalyzing}
              rows={6}
              required={analysisMode === 'text'}
            />
          </div>

          <div className="form-group">
            <label htmlFor="wrongAnswer">错误答案（可选）</label>
            <textarea
              id="wrongAnswer"
              value={formData.wrongAnswer}
              onChange={(e) => setFormData({ ...formData, wrongAnswer: e.target.value })}
              placeholder={
                analysisMode === 'image'
                  ? '可选，AI会从图片中识别错误答案'
                  : '请输入学生的错误答案...'
              }
              disabled={isAnalyzing}
              rows={3}
            />
          </div>

          <div className="form-actions">
            {analysisMode === 'image' ? (
              <button
                type="submit"
                disabled={isAnalyzing || images.length === 0}
                style={{
                  width: '100%',
                  padding: '14px',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: isAnalyzing || images.length === 0 ? 'not-allowed' : 'pointer',
                  fontSize: '16px',
                  fontWeight: 'bold',
                  background: isAnalyzing ? '#93c5fd' : '#3b82f6',
                  color: 'white',
                  opacity: images.length === 0 ? 0.5 : 1,
                }}
              >
                {isAnalyzing
                  ? '🤖 AI 分析中（含图片理解）...'
                  : '📷 分析图片中的错题'}
              </button>
            ) : (
              <button type="submit" disabled={isAnalyzing}>
                {isAnalyzing ? '🤖 AI 分析中...' : '📝 开始分析'}
              </button>
            )}
          </div>
        </form>
      </div>

      {analysisResult && (
        <div>
          <AnalysisResult result={analysisResult} />
          <div style={{ marginTop: '20px', textAlign: 'center' }}>
            <button
              onClick={handleSave}
              style={{
                padding: '12px 32px',
                fontSize: '16px',
                background: saved ? '#10b981' : '#3b82f6',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
              }}
            >
              {saved ? '✅ 已保存！' : '💾 保存到错题本'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default AddQuestionPage;
