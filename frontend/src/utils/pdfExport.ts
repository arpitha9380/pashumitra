import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export const exportToPDF = (title: string, headers: string[], dataRows: (string | number)[][], filename: string) => {
  const doc = new jsPDF();

  // Header Title
  doc.setFontSize(18);
  doc.setTextColor(21, 128, 61); // Green color
  doc.text(title, 14, 20);

  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Generated on: ${new Date().toLocaleString('en-IN')} | PashuMitra — AI-Powered Dairy Farm Management & Decision Support System`, 14, 28);

  autoTable(doc, {
    startY: 34,
    head: [headers],
    body: dataRows,
    theme: 'grid',
    headStyles: { fillColor: [21, 128, 61], textColor: 255, fontStyle: 'bold' },
    styles: { fontSize: 9, cellPadding: 3 },
    alternateRowStyles: { fillColor: [240, 253, 244] },
  });

  doc.save(`${filename}.pdf`);
};
