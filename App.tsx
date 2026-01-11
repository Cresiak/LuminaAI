
import React, { useState, useCallback, useEffect } from 'react';
import { EnhancedImage, ProcessingStatus } from './types';
import DropZone from './components/DropZone';
import ImageCard from './components/ImageCard';
import ComparisonModal from './components/ComparisonModal';
import { enhanceImage } from './services/gemini';

const App: React.FC = () => {
  const [images, setImages] = useState<EnhancedImage[]>([]);
  const [activeImage, setActiveImage] = useState<EnhancedImage | null>(null);
  const [isProcessingQueue, setIsProcessingQueue] = useState(false);

  const onFilesAdded = (files: File[]) => {
    const newImages: EnhancedImage[] = files.map(file => ({
      id: Math.random().toString(36).substring(7),
      name: file.name,
      originalUrl: URL.createObjectURL(file),
      status: ProcessingStatus.IDLE,
      progress: 0
    }));
    setImages(prev => [...prev, ...newImages]);
  };

  const removeImage = (id: string) => {
    setImages(prev => {
      const target = prev.find(img => img.id === id);
      if (target) URL.revokeObjectURL(target.originalUrl);
      return prev.filter(img => img.id !== id);
    });
  };

  // Helper to convert blob to base64
  const fileToBase64 = (url: string): Promise<string> => {
    return new Promise((resolve, reject) => {
      fetch(url)
        .then(res => res.blob())
        .then(blob => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        })
        .catch(reject);
    });
  };

  const processNextInQueue = useCallback(async () => {
    const nextToProcess = images.find(img => img.status === ProcessingStatus.IDLE);
    
    if (!nextToProcess) {
      setIsProcessingQueue(false);
      return;
    }

    setIsProcessingQueue(true);

    // Update status to processing
    setImages(prev => prev.map(img => 
      img.id === nextToProcess.id 
        ? { ...img, status: ProcessingStatus.PROCESSING } 
        : img
    ));

    try {
      const base64 = await fileToBase64(nextToProcess.originalUrl);
      // We assume it's an image, we can try to get the real mime type
      const mimeType = base64.split(';')[0].split(':')[1] || 'image/jpeg';
      
      const enhancedUrl = await enhanceImage(base64, mimeType);

      setImages(prev => prev.map(img => 
        img.id === nextToProcess.id 
          ? { ...img, status: ProcessingStatus.COMPLETED, enhancedUrl } 
          : img
      ));
    } catch (error: any) {
      setImages(prev => prev.map(img => 
        img.id === nextToProcess.id 
          ? { ...img, status: ProcessingStatus.FAILED, error: error.message } 
          : img
      ));
    }
  }, [images]);

  useEffect(() => {
    const idleCount = images.filter(img => img.status === ProcessingStatus.IDLE).length;
    if (idleCount > 0 && !isProcessingQueue) {
      processNextInQueue();
    }
  }, [images, isProcessingQueue, processNextInQueue]);

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="px-6 py-6 border-b border-slate-800 bg-slate-900/50 sticky top-0 z-40 backdrop-blur-md">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <div>
              <h1 className="text-2xl font-black text-white tracking-tight">LUMINA <span className="text-blue-400">AI</span></h1>
              <p className="text-slate-400 text-sm font-medium">Professional Photo Enhancement Lab</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
             <div className="bg-slate-800 rounded-xl px-4 py-2 border border-slate-700">
               <span className="text-xs text-slate-500 uppercase font-bold tracking-widest block mb-0.5">Model</span>
               <span className="text-sm font-semibold text-blue-400">Gemini 2.5 Flash Image</span>
             </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto p-6 flex flex-col gap-8">
        
        {/* Intro Section */}
        <section className="text-center md:text-left max-w-2xl">
          <h2 className="text-3xl font-bold text-white mb-3">Instant AI Perfection.</h2>
          <p className="text-slate-400 leading-relaxed">
            Drag and drop your photos to automatically balance lighting, correct color casts, and recover fine details. Our AI retoucher analyzes every pixel to deliver studio-quality results in seconds.
          </p>
        </section>

        {/* Drop Zone */}
        <section>
          <DropZone onFilesAdded={onFilesAdded} isProcessing={false} />
        </section>

        {/* Results Grid */}
        <section className="flex-1">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
               <h3 className="text-xl font-bold text-white">Your Workspace</h3>
               {images.length > 0 && (
                 <span className="bg-blue-500 text-white text-[10px] font-black px-2 py-0.5 rounded-full">
                   {images.length}
                 </span>
               )}
            </div>
            {images.length > 0 && (
              <button 
                onClick={() => setImages([])}
                className="text-slate-500 hover:text-red-400 text-sm font-medium transition-colors flex items-center gap-1"
              >
                Clear all
              </button>
            )}
          </div>

          {images.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 bg-slate-900/30 rounded-3xl border border-slate-800 border-dashed">
              <div className="text-slate-600 mb-4 opacity-20">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-24 h-24" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <p className="text-slate-500 text-lg">No photos uploaded yet.</p>
              <p className="text-slate-600 text-sm">Upload some images to see the magic happen.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {images.map(img => (
                <ImageCard 
                  key={img.id} 
                  image={img} 
                  onView={setActiveImage} 
                  onRemove={removeImage}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Comparison Modal Overlay */}
      {activeImage && (
        <ComparisonModal 
          image={activeImage} 
          onClose={() => setActiveImage(null)} 
        />
      )}

      {/* Footer */}
      <footer className="p-8 border-t border-slate-800 text-center bg-slate-950 mt-auto">
        <p className="text-slate-600 text-sm">
          &copy; {new Date().getFullYear()} Lumina AI Photo Lab. Powered by Gemini. All rights reserved.
        </p>
      </footer>
    </div>
  );
};

export default App;
