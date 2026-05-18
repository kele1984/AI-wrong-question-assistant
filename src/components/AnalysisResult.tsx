import React from 'react';

interface AnalysisResultProps {
  result: {
    error_type: string;
    error_detail: string;
    knowledge_points: string[];
    difficulty: string;
    solution_steps: Array<{
      step: number;
      content: string;
      highlight: string;
    }>;
    tips: string;
    textbook_id: string;
    chapter_path: string;
    chapter_title: string;
    similar_questions: Array<{
      question: string;
      answer: string;
      hint: string;
    }>;
  };
}

const AnalysisResult: React.FC<AnalysisResultProps> = ({ result }) => {
  return (
    <div style={{
      marginTop: '32px',
      background: 'white',
      padding: '24px',
      borderRadius: '12px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
    }}>
      <h3 style={{ color: '#2c3e50', marginTop: 0, marginBottom: '20px' }}>
        🤖 AI 分析结果
      </h3>

      {/* 错误类型 */}
      <div style={{ marginBottom: '16px' }}>
        <h4 style={{ color: '#e74c3c', marginBottom: '8px', fontSize: '14px' }}>
          ❌ 错误类型：{result.error_type}
        </h4>
        <p style={{ fontSize: '14px', color: '#555', margin: 0 }}>
          {result.error_detail}
        </p>
      </div>

      {/* 知识点 */}
      <div style={{ marginBottom: '16px' }}>
        <h4 style={{ color: '#3498db', marginBottom: '8px', fontSize: '14px' }}>
          📚 知识点：
        </h4>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {result.knowledge_points.map(kp => (
            <span
              key={kp}
              style={{
                background: '#e3f2fd',
                color: '#1976d2',
                padding: '4px 12px',
                borderRadius: '20px',
                fontSize: '13px'
              }}
            >
              {kp}
            </span>
          ))}
        </div>
      </div>

      {/* 教材定位 */}
      <div style={{ marginBottom: '16px', background: '#fff3e0', padding: '12px', borderRadius: '8px' }}>
        <h4 style={{ color: '#e65100', marginBottom: '6px', fontSize: '14px' }}>
          📍 教材章节：
        </h4>
        <p style={{ fontSize: '13px', color: '#e65100', margin: 0 }}>
          人教版高中数学必修一 / 第 {result.chapter_path} 节 / {result.chapter_title}
        </p>
      </div>

      {/* 解题步骤 */}
      <div style={{ marginBottom: '16px' }}>
        <h4 style={{ color: '#27ae60', marginBottom: '12px', fontSize: '14px' }}>
          ✨ 解题步骤：
        </h4>
        {result.solution_steps.map(step => (
          <div key={step.step} style={{ marginBottom: '8px', paddingLeft: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
              <span style={{
                background: '#3498db',
                color: 'white',
                width: '24px',
                height: '24px',
                borderRadius: '50%',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '12px',
                flexShrink: 0
              }}>
                {step.step}
              </span>
              <span style={{ fontSize: '14px', color: '#555' }}>
                {step.content}
                {step.highlight && (
                  <b style={{ color: '#2c3e50', marginLeft: '4px' }}>
                    [{step.highlight}]
                  </b>
                )}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* 学习建议 */}
      <div style={{ marginBottom: '16px', background: '#e8f5e9', padding: '12px', borderRadius: '8px' }}>
        <h4 style={{ color: '#2e7d32', marginBottom: '6px', fontSize: '14px' }}>
          💡 学习建议：
        </h4>
        <p style={{ fontSize: '13px', color: '#2e7d32', margin: 0 }}>
          {result.tips}
        </p>
      </div>

      {/* 同类题推荐 */}
      <div>
        <h4 style={{ color: '#8e44ad', marginBottom: '12px', fontSize: '14px' }}>
          📝 同类题推荐：
        </h4>
        {result.similar_questions.map((q, idx) => (
          <div key={idx} style={{ marginBottom: '12px', background: '#f3e5f5', padding: '12px', borderRadius: '8px' }}>
            <div style={{ fontWeight: 500, color: '#4a148c', marginBottom: '4px', fontSize: '14px' }}>
              {q.question}
            </div>
            <div style={{ fontSize: '12px', color: '#7b1fa2' }}>
              答案：{q.answer}
              <br />
              <span style={{ color: '#9c27b0' }}>提示：{q.hint}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AnalysisResult;
