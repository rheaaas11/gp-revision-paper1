import jsPDF from 'jspdf';

export const downloadPDF = (title: string, content: string) => {
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.text(title, 10, 20);
  doc.setFontSize(12);
  const splitContent = doc.splitTextToSize(content, 180);
  doc.text(splitContent, 10, 30);
  doc.save(`${title.replace(/\s+/g, '_')}.pdf`);
};
