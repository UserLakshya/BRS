
import React, { useState, useMemo } from 'react';
import { 
  BookType, 
  BalanceType, 
  TransactionType, 
  BRSTransaction, 
  BRSState 
} from './types';
import { TRANSACTION_METADATA, getAdjustmentType } from './constants';
import { getTutorExplanation } from './services/geminiService';

const Header: React.FC = () => (
  <header className="bg-white border-b-4 border-blue-600 p-6 mb-10 shadow-sm">
    <div className="max-w-6xl mx-auto flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-14 h-14 bg-blue-600 rounded-2xl flex items-center justify-center text-white shadow-lg">
          <i className="fas fa-calculator text-2xl"></i>
        </div>
        <div>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight leading-none">BRS MASTER</h1>
          <p className="text-xs font-bold text-blue-600 uppercase tracking-widest mt-1">Class 11 Accounting Lab</p>
        </div>
      </div>
      <div className="hidden md:flex gap-4">
        <div className="text-right">
          <p className="text-[10px] font-black text-gray-400 uppercase">Educational Tool</p>
          <p className="text-sm font-bold text-gray-700 italic">"Concept First, Math Second"</p>
        </div>
      </div>
    </div>
  </header>
);

const App: React.FC = () => {
  const [step, setStep] = useState<number>(0);
  const [state, setState] = useState<BRSState>({
    startingBook: BookType.CASH_BOOK,
    startingBalanceType: BalanceType.DEBIT,
    startingAmount: 0,
    date: new Date().toISOString().split('T')[0],
    transactions: []
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTxType, setActiveTxType] = useState<TransactionType | null>(null);
  const [tempAmount, setTempAmount] = useState<string>('');
  const [tempDate, setTempDate] = useState<string>(state.date);
  const [tempLabel, setTempLabel] = useState<string>('');
  const [tempAdj, setTempAdj] = useState<'ADD' | 'SUBTRACT'>('ADD');

  const [tutorMessage, setTutorMessage] = useState<string | null>(null);
  const [isLoadingTutor, setIsLoadingTutor] = useState(false);

  const handleAskTutor = async (query: string) => {
    setIsLoadingTutor(true);
    const msg = await getTutorExplanation(query);
    setTutorMessage(msg);
    setIsLoadingTutor(false);
  };

  const openAddModal = (type: TransactionType) => {
    setActiveTxType(type);
    setTempAmount('');
    setTempDate(state.date);
    setTempLabel('');
    setTempAdj('ADD');
    setIsModalOpen(true);
  };

  const handleAddTransaction = () => {
    if (!activeTxType || !tempAmount || isNaN(parseFloat(tempAmount))) return;
    
    let adjustment: 'ADD' | 'SUBTRACT';
    
    if (activeTxType === TransactionType.CUSTOM) {
      adjustment = tempAdj;
    } else {
      const isOverdraft = (state.startingBook === BookType.CASH_BOOK && state.startingBalanceType === BalanceType.CREDIT) ||
                          (state.startingBook === BookType.PASS_BOOK && state.startingBalanceType === BalanceType.DEBIT);
      adjustment = getAdjustmentType(activeTxType, state.startingBook, isOverdraft);
    }

    const newTx: BRSTransaction = {
      id: Math.random().toString(36).substr(2, 9),
      type: activeTxType,
      customLabel: activeTxType === TransactionType.CUSTOM ? tempLabel : undefined,
      amount: parseFloat(tempAmount),
      date: tempDate,
      adjustment,
      reason: activeTxType === TransactionType.CUSTOM ? 'User entered custom transaction' : TRANSACTION_METADATA[activeTxType].description
    };
    
    setState(prev => ({ ...prev, transactions: [...prev.transactions, newTx] }));
    setIsModalOpen(false);
    setActiveTxType(null);
  };

  const removeTransaction = (id: string) => {
    setState(prev => ({ ...prev, transactions: prev.transactions.filter(t => t.id !== id) }));
  };

  const calculations = useMemo(() => {
    let plusItems = 0;
    let minusItems = 0;
    const isFavorable = (state.startingBook === BookType.CASH_BOOK && state.startingBalanceType === BalanceType.DEBIT) ||
                       (state.startingBook === BookType.PASS_BOOK && state.startingBalanceType === BalanceType.CREDIT);
    if (isFavorable) plusItems += state.startingAmount;
    else minusItems += state.startingAmount;
    state.transactions.forEach(t => {
      if (t.adjustment === 'ADD') plusItems += t.amount;
      else minusItems += t.amount;
    });
    const diff = Math.abs(plusItems - minusItems);
    const targetBook = state.startingBook === BookType.CASH_BOOK ? BookType.PASS_BOOK : BookType.CASH_BOOK;
    let finalType: BalanceType;
    if (targetBook === BookType.PASS_BOOK) {
      finalType = plusItems > minusItems ? BalanceType.CREDIT : BalanceType.DEBIT;
    } else {
      finalType = plusItems > minusItems ? BalanceType.DEBIT : BalanceType.CREDIT;
    }
    return { plusItems, minusItems, diff, finalType, targetBook };
  }, [state]);

  const renderStep = () => {
    switch (step) {
      case 0:
        return (
          <div className="max-w-4xl mx-auto space-y-8 animate-fadeIn">
            <div className="bg-white rounded-3xl p-10 border-2 border-gray-100 shadow-xl shadow-gray-200/50">
              <div className="flex items-center gap-4 mb-10">
                <div className="w-10 h-10 bg-gray-900 text-white rounded-full flex items-center justify-center font-black">1</div>
                <h2 className="text-2xl font-black text-gray-900 uppercase tracking-tight">Step 1: Set Your Opening Balance</h2>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="space-y-6">
                  <div>
                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest block mb-4">Book Selection</label>
                    <div className="grid grid-cols-2 gap-3">
                      <button 
                        onClick={() => setState(s => ({ ...s, startingBook: BookType.CASH_BOOK }))}
                        className={`p-6 rounded-2xl border-4 transition-all flex flex-col items-center gap-3 ${state.startingBook === BookType.CASH_BOOK ? 'border-blue-600 bg-blue-50 text-blue-800' : 'border-gray-50 bg-gray-50 text-gray-400'}`}
                      >
                        <i className="fas fa-book-open text-2xl"></i>
                        <span className="font-black text-xs uppercase tracking-widest">Cash Book</span>
                      </button>
                      <button 
                        onClick={() => setState(s => ({ ...s, startingBook: BookType.PASS_BOOK }))}
                        className={`p-6 rounded-2xl border-4 transition-all flex flex-col items-center gap-3 ${state.startingBook === BookType.PASS_BOOK ? 'border-blue-600 bg-blue-50 text-blue-800' : 'border-gray-50 bg-gray-50 text-gray-400'}`}
                      >
                        <i className="fas fa-university text-2xl"></i>
                        <span className="font-black text-xs uppercase tracking-widest">Pass Book</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest block mb-4">Balance Type</label>
                    <div className="grid grid-cols-2 gap-3">
                      <button 
                        onClick={() => setState(s => ({ ...s, startingBalanceType: BalanceType.DEBIT }))}
                        className={`py-5 rounded-2xl border-4 transition-all font-black text-sm uppercase tracking-widest ${state.startingBalanceType === BalanceType.DEBIT ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-50 bg-gray-50 text-gray-400'}`}
                      >
                        Debit (Dr.)
                      </button>
                      <button 
                        onClick={() => setState(s => ({ ...s, startingBalanceType: BalanceType.CREDIT }))}
                        className={`py-5 rounded-2xl border-4 transition-all font-black text-sm uppercase tracking-widest ${state.startingBalanceType === BalanceType.CREDIT ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-50 bg-gray-50 text-gray-400'}`}
                      >
                        Credit (Cr.)
                      </button>
                    </div>
                  </div>
                </div>

                <div className="bg-gray-50 rounded-3xl p-8 flex flex-col justify-center border-2 border-gray-100">
                  <label className="text-xs font-black text-gray-400 uppercase tracking-widest block mb-4 text-center">Amount of Balance</label>
                  <div className="relative mb-6">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-black text-4xl">₹</span>
                    <input 
                      type="number" 
                      value={state.startingAmount || ''} 
                      onChange={(e) => setState(s => ({ ...s, startingAmount: parseFloat(e.target.value) || 0 }))}
                      className="w-full pl-12 pr-4 py-8 rounded-2xl bg-white border-4 border-gray-200 focus:border-blue-500 transition-all text-6xl font-black text-gray-900 outline-none text-center"
                      placeholder="0"
                    />
                  </div>
                  <p className="text-xs text-gray-400 text-center font-bold">Enter the opening amount from your textbook problem.</p>
                </div>
              </div>

              <div className="mt-12 flex justify-center">
                <button 
                  disabled={!state.startingAmount}
                  onClick={() => setStep(1)}
                  className="bg-blue-600 text-white px-16 py-6 rounded-3xl font-black text-2xl hover:bg-blue-700 transition-all shadow-2xl shadow-blue-200 disabled:opacity-20 flex items-center gap-4 uppercase tracking-tighter"
                >
                  Confirm & Go To Entries <i className="fas fa-arrow-right"></i>
                </button>
              </div>
            </div>
          </div>
        );

      case 1:
        return (
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 animate-fadeIn relative px-4 pb-20">
            {/* ENHANCED MODAL */}
            {isModalOpen && (
              <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-gray-900/90 backdrop-blur-md animate-fadeIn">
                <div className="bg-white rounded-[3rem] w-full max-w-xl shadow-2xl p-10 animate-slideIn border-4 border-blue-600">
                  <div className="flex justify-between items-start mb-8">
                    <div>
                      <h3 className="text-2xl font-black text-gray-900 uppercase tracking-tight">
                        {activeTxType === TransactionType.CUSTOM ? 'Add New Entry' : 'Transaction Amount'}
                      </h3>
                      <p className="text-sm text-blue-600 font-black mt-2 uppercase tracking-widest">
                        {activeTxType && TRANSACTION_METADATA[activeTxType].label}
                      </p>
                    </div>
                    <button onClick={() => setIsModalOpen(false)} className="w-12 h-12 rounded-full bg-gray-100 text-gray-400 flex items-center justify-center hover:bg-gray-200 text-xl"><i className="fas fa-times"></i></button>
                  </div>
                  
                  <div className="space-y-6">
                    {activeTxType === TransactionType.CUSTOM && (
                      <div className="space-y-2">
                         <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Transaction Label</label>
                         <input 
                           type="text" 
                           value={tempLabel}
                           onChange={(e) => setTempLabel(e.target.value)}
                           className="w-full px-6 py-4 rounded-2xl bg-gray-50 border-4 border-gray-100 focus:border-blue-200 outline-none font-bold text-lg"
                           placeholder="Enter transaction name..."
                         />
                         <div className="flex gap-2 mt-2">
                            <button 
                              onClick={() => setTempAdj('ADD')}
                              className={`flex-1 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest border-2 transition-all ${tempAdj === 'ADD' ? 'bg-green-600 text-white border-green-600' : 'bg-white text-gray-400 border-gray-100'}`}
                            >
                              (+) Plus Item
                            </button>
                            <button 
                              onClick={() => setTempAdj('SUBTRACT')}
                              className={`flex-1 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest border-2 transition-all ${tempAdj === 'SUBTRACT' ? 'bg-red-600 text-white border-red-600' : 'bg-white text-gray-400 border-gray-100'}`}
                            >
                              (-) Minus Item
                            </button>
                         </div>
                      </div>
                    )}

                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Value (Amount)</label>
                      <div className="relative">
                        <span className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-400 font-black text-4xl">₹</span>
                        <input 
                          autoFocus={activeTxType !== TransactionType.CUSTOM}
                          type="number" 
                          value={tempAmount}
                          onChange={(e) => setTempAmount(e.target.value)}
                          className="w-full pl-20 pr-10 py-10 rounded-[2rem] bg-gray-50 border-4 border-transparent focus:border-blue-100 focus:bg-white outline-none font-black text-7xl text-gray-900 text-center"
                          placeholder="0"
                        />
                      </div>
                    </div>

                    <div className="flex gap-4 pt-4">
                      <button 
                        onClick={() => setIsModalOpen(false)}
                        className="flex-1 py-5 rounded-2xl font-black text-gray-400 bg-gray-50 hover:bg-gray-100 transition-all uppercase tracking-widest text-xs"
                      >
                        Cancel
                      </button>
                      <button 
                        disabled={!tempAmount || (activeTxType === TransactionType.CUSTOM && !tempLabel)}
                        onClick={handleAddTransaction}
                        className="flex-2 px-12 py-5 rounded-2xl bg-blue-600 text-white font-black hover:bg-blue-700 transition-all shadow-xl shadow-blue-200 uppercase tracking-widest text-xs disabled:opacity-20"
                      >
                        Add to Audit
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Selection Column */}
            <div className="lg:col-span-7 space-y-10">
              <section className="bg-white rounded-[2.5rem] p-8 shadow-xl border-2 border-gray-100">
                <div className="flex justify-between items-center mb-8">
                  <h3 className="text-2xl font-black text-gray-900 uppercase tracking-tighter">Choose Transaction</h3>
                  <div className="bg-blue-600 text-white text-[10px] font-black px-4 py-2 rounded-full uppercase tracking-widest">Step 2: Adjustment Selection</div>
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {(Object.keys(TRANSACTION_METADATA) as TransactionType[]).map(type => (
                    <button
                      key={type}
                      onClick={() => openAddModal(type)}
                      className={`group p-5 rounded-[1.5rem] border-4 transition-all text-left flex items-start gap-4 ${type === TransactionType.CUSTOM ? 'border-dashed border-gray-300 hover:border-blue-600 hover:bg-blue-50/50' : 'border-gray-50 bg-gray-50/30 hover:border-blue-500 hover:bg-blue-50/50'}`}
                    >
                      <div className={`bg-white border-2 p-3 rounded-xl transition-all shrink-0 ${type === TransactionType.CUSTOM ? 'border-blue-100 text-blue-600' : 'border-gray-100 text-gray-600'}`}>
                        <i className={`fas ${TRANSACTION_METADATA[type].icon} text-xl`}></i>
                      </div>
                      <div className="flex-1 overflow-hidden">
                        <div className="font-black text-xs text-gray-900 leading-tight mb-1 group-hover:text-blue-800 break-words line-clamp-2 uppercase tracking-tighter">{TRANSACTION_METADATA[type].label}</div>
                        <div className="text-[9px] text-gray-400 font-bold uppercase tracking-widest mt-1">Tap to add</div>
                      </div>
                    </button>
                  ))}
                </div>
              </section>

              <section className="bg-white rounded-[2.5rem] p-10 shadow-xl border-2 border-gray-100 min-h-[500px]">
                <div className="flex justify-between items-center mb-10">
                  <h3 className="text-2xl font-black text-gray-900 uppercase tracking-tighter">Entries History</h3>
                  <div className="bg-gray-900 text-white px-5 py-2 rounded-full font-black text-xs">{state.transactions.length} Active Items</div>
                </div>

                {state.transactions.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-24 bg-gray-50/50 rounded-[2rem] border-4 border-dashed border-gray-100">
                    <i className="fas fa-folder-open text-6xl text-gray-200 mb-6"></i>
                    <p className="text-gray-400 font-black uppercase text-sm tracking-[0.3em]">No entries yet</p>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {state.transactions.map((t) => (
                      <div 
                        key={t.id} 
                        className={`flex items-center gap-6 p-6 rounded-[2rem] border-4 shadow-sm transition-all animate-slideIn ${
                          t.adjustment === 'ADD' 
                          ? 'border-green-100 bg-green-50/20 hover:border-green-400 hover:bg-green-50 hover:shadow-green-100' 
                          : 'border-red-100 bg-red-50/20 hover:border-red-400 hover:bg-red-50 hover:shadow-red-100'
                        }`}
                      >
                        <div className={`w-16 h-16 rounded-[1.2rem] flex flex-col items-center justify-center shrink-0 border-4 shadow-sm ${t.adjustment === 'ADD' ? 'bg-green-600 text-white border-green-700' : 'bg-red-600 text-white border-red-700'}`}>
                          <i className={`fas ${t.adjustment === 'ADD' ? 'fa-plus' : 'fa-minus'} text-xl`}></i>
                        </div>
                        <div className="flex-1">
                          <div className={`text-[10px] font-black uppercase tracking-[0.2em] mb-1 ${t.adjustment === 'ADD' ? 'text-green-700' : 'text-red-700'}`}>
                            {t.adjustment === 'ADD' ? '(+) Added To Balance' : '(-) Less From Balance'}
                          </div>
                          <div className="font-black text-gray-900 text-lg leading-tight mb-1">
                            {t.type === TransactionType.CUSTOM ? t.customLabel : TRANSACTION_METADATA[t.type].label}
                          </div>
                        </div>
                        <div className="text-right flex flex-col items-end min-w-[150px]">
                          <div className={`text-4xl font-black tabular-nums tracking-tighter ${t.adjustment === 'ADD' ? 'text-green-700' : 'text-red-700'}`}>
                             ₹{t.amount.toLocaleString(undefined, { minimumFractionDigits: 0 })}
                          </div>
                          <button 
                            onClick={() => removeTransaction(t.id)}
                            className="mt-2 text-[10px] font-black text-gray-400 hover:text-red-600 uppercase tracking-widest transition-all"
                          >
                            <i className="fas fa-trash-alt mr-1"></i> Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* Real-time Audit Sidebar */}
            <div className="lg:col-span-5 space-y-6">
              <div className="bg-gray-900 text-white rounded-[3rem] p-8 shadow-2xl sticky top-8 border-4 border-blue-600">
                <div className="flex items-center gap-4 mb-8 border-b border-white/10 pb-6">
                  <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg"><i className="fas fa-microchip text-xl"></i></div>
                  <h3 className="text-xl font-black uppercase tracking-tighter">Live Calculation</h3>
                </div>
                
                <div className="space-y-6">
                  <div className="flex justify-between items-center py-2 px-4 rounded-xl bg-white/5 border border-white/10">
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Opening ({state.startingBook === BookType.CASH_BOOK ? 'CB' : 'PB'})</span>
                    <span className="font-black text-2xl tabular-nums">₹{state.startingAmount.toLocaleString()}</span>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex justify-between items-center p-4 rounded-xl bg-green-500/10 border border-green-500/20">
                      <span className="text-[10px] font-black text-green-400 uppercase tracking-widest">Add (+) Sum</span>
                      <span className="font-black text-2xl text-green-400 tabular-nums">+₹{state.transactions.filter(t => t.adjustment === 'ADD').reduce((a, c) => a + c.amount, 0).toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center p-4 rounded-xl bg-red-500/10 border border-red-500/20">
                      <span className="text-[10px] font-black text-red-400 uppercase tracking-widest">Less (-) Sum</span>
                      <span className="font-black text-2xl text-red-400 tabular-nums">-₹{state.transactions.filter(t => t.adjustment === 'SUBTRACT').reduce((a, c) => a + c.amount, 0).toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="py-10 text-center bg-white/5 rounded-[2.5rem] border-4 border-white/5">
                    <div className="text-[10px] font-black text-blue-400 uppercase tracking-[0.4em] mb-4">Calculated Audit Result</div>
                    <div className="text-7xl font-black tracking-tighter text-white mb-4 tabular-nums">₹{calculations.diff.toLocaleString()}</div>
                    <div className="inline-flex items-center px-6 py-2 rounded-full bg-blue-600 text-white text-[10px] font-black uppercase tracking-[0.2em] shadow-lg">
                      {calculations.targetBook} • {calculations.finalType}
                    </div>
                  </div>

                  <button 
                    onClick={() => setStep(2)}
                    className="w-full bg-white text-gray-900 py-6 rounded-3xl font-black text-xl hover:bg-gray-100 transition-all shadow-xl flex items-center justify-center gap-4 uppercase tracking-widest text-sm"
                  >
                    Generate BRS Report <i className="fas fa-file-invoice text-blue-600"></i>
                  </button>
                </div>

                <div className="mt-12 pt-10 border-t border-white/10">
                  <div className="bg-white/5 rounded-3xl p-6 border border-white/10">
                    <div className="flex items-center gap-3 mb-4">
                      <i className="fas fa-graduation-cap text-blue-400"></i>
                      <span className="text-xs font-black uppercase tracking-widest text-blue-300">Teacher Insight</span>
                    </div>
                    <p className="text-[10px] text-white/50 leading-relaxed font-bold mb-4">Additions and subtractions are highlighted clearly. Remember: if we start with Cash Book, items that increase our bank balance are added!</p>
                    <button 
                      onClick={() => handleAskTutor(`Explain why we ${calculations.diff > 0 ? 'added' : 'subtracted'} items starting from ${state.startingBook}`)}
                      className="w-full py-4 rounded-2xl bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-blue-500 transition-all"
                    >
                      AI Teacher Logic
                    </button>
                    {tutorMessage && (
                      <div className="mt-4 p-5 rounded-2xl bg-blue-950 text-[11px] font-bold leading-relaxed border border-blue-900 animate-fadeIn text-blue-100 italic">
                        "{tutorMessage}"
                        <button onClick={() => setTutorMessage(null)} className="block mt-4 font-black text-blue-500 uppercase tracking-widest text-[9px] hover:text-white underline">Got it, thanks!</button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="max-w-5xl mx-auto pb-40 animate-fadeIn px-4">
            <div className="bg-white rounded-[4rem] p-16 shadow-2xl border-4 border-gray-900 relative">
              <div className="flex flex-col md:flex-row justify-between gap-12 mb-20">
                <div>
                  <h2 className="text-6xl font-black text-gray-900 tracking-tight leading-none mb-6">BANK RECONCILIATION</h2>
                  <div className="flex flex-wrap items-center gap-4">
                    <span className="text-xs font-black text-white bg-gray-900 px-5 py-2 rounded-full uppercase tracking-widest">Final Audit Report</span>
                    <span className="text-xs font-black text-blue-700 bg-blue-50 px-5 py-2 rounded-full uppercase tracking-widest border-2 border-blue-100">Date: {state.date}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] font-black text-gray-400 uppercase tracking-[0.4em] mb-4">Computed Reconciled Balance</div>
                  <div className="text-8xl font-black text-blue-600 tracking-tighter tabular-nums mb-2">₹{calculations.diff.toLocaleString()}</div>
                  <div className="text-sm font-black text-gray-900 uppercase tracking-[0.3em] bg-gray-50 px-6 py-2 rounded-full inline-block border-2 border-gray-100">
                    {calculations.targetBook} ({calculations.finalType})
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b-8 border-gray-900">
                      <th className="py-8 font-black text-gray-900 uppercase text-xs tracking-[0.4em] w-1/2 px-4">Description of Particulars</th>
                      <th className="py-8 font-black text-gray-900 uppercase text-xs tracking-[0.4em] text-right px-10">Plus (+)</th>
                      <th className="py-8 font-black text-gray-900 uppercase text-xs tracking-[0.4em] text-right px-4">Minus (-)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    <tr className="bg-gray-50/50">
                      <td className="py-10 font-black text-gray-900 text-2xl uppercase tracking-tighter px-8">Balance as per {state.startingBook === BookType.CASH_BOOK ? 'Cash Book' : 'Pass Book'} ({state.startingBalanceType})</td>
                      <td className="py-10 text-right px-10 font-black text-4xl tabular-nums">
                        {(state.startingBalanceType === (state.startingBook === BookType.CASH_BOOK ? BalanceType.DEBIT : BalanceType.CREDIT)) ? state.startingAmount.toLocaleString(undefined, { minimumFractionDigits: 0 }) : '-'}
                      </td>
                      <td className="py-10 text-right font-black text-4xl tabular-nums px-8">
                        {(state.startingBalanceType !== (state.startingBook === BookType.CASH_BOOK ? BalanceType.DEBIT : BalanceType.CREDIT)) ? state.startingAmount.toLocaleString(undefined, { minimumFractionDigits: 0 }) : '-'}
                      </td>
                    </tr>
                    {state.transactions.map(t => (
                      <tr key={t.id} className="hover:bg-blue-50/20 transition-colors">
                        <td className="py-8 px-8">
                          <div className={`text-[10px] font-black uppercase mb-2 tracking-widest ${t.adjustment === 'ADD' ? 'text-green-600' : 'text-red-600'}`}>
                            {t.adjustment === 'ADD' ? 'Addition (+)' : 'Subtraction (-)'}
                          </div>
                          <div className="font-black text-gray-800 text-xl tracking-tight">
                            {t.type === TransactionType.CUSTOM ? t.customLabel : TRANSACTION_METADATA[t.type].label}
                          </div>
                        </td>
                        <td className="py-8 text-right px-10 font-black text-3xl tabular-nums text-green-600">
                          {t.adjustment === 'ADD' ? t.amount.toLocaleString(undefined, { minimumFractionDigits: 0 }) : '-'}
                        </td>
                        <td className="py-8 text-right font-black text-3xl tabular-nums text-red-600 px-8">
                          {t.adjustment === 'SUBTRACT' ? t.amount.toLocaleString(undefined, { minimumFractionDigits: 0 }) : '-'}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-gray-900 text-white shadow-2xl">
                      <td className="py-14 px-10 font-black text-3xl uppercase tracking-widest flex items-center gap-6">
                         <i className="fas fa-check-double text-blue-400"></i> Reconciled Final Figure
                      </td>
                      <td colSpan={2} className="py-14 px-10 text-right text-8xl font-black tabular-nums tracking-tighter text-blue-400">
                         ₹{calculations.diff.toLocaleString(undefined, { minimumFractionDigits: 0 })}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="mt-20 grid grid-cols-1 md:grid-cols-12 gap-10 no-print">
                 <div className="md:col-span-8 p-10 rounded-[3rem] bg-blue-50 border-4 border-blue-100 flex items-start gap-8 shadow-inner">
                    <div className="w-16 h-16 bg-blue-600 text-white rounded-3xl flex items-center justify-center shrink-0 shadow-lg text-2xl">
                      <i className="fas fa-graduation-cap"></i>
                    </div>
                    <div>
                      <h4 className="font-black text-blue-900 uppercase tracking-[0.2em] text-sm mb-4">Examination Recap</h4>
                      <p className="text-sm text-blue-800 font-bold leading-relaxed mb-6">
                        Successful Reconciliation! Starting with <strong>{state.startingBook}</strong>, 
                        the resulting <strong>{calculations.targetBook}</strong> figure is <strong>₹{calculations.diff.toLocaleString()}</strong>.
                        Note that Plus Items total <strong>₹{calculations.plusItems.toLocaleString()}</strong> while Minus Items total <strong>₹{calculations.minusItems.toLocaleString()}</strong>.
                      </p>
                    </div>
                 </div>
                 <div className="md:col-span-4 p-12 rounded-[3rem] bg-gray-900 text-white flex flex-col justify-center items-center text-center group transition-all hover:bg-black">
                    <button 
                      onClick={() => {
                        setState({
                          startingBook: BookType.CASH_BOOK,
                          startingBalanceType: BalanceType.DEBIT,
                          startingAmount: 0,
                          date: new Date().toISOString().split('T')[0],
                          transactions: []
                        });
                        setStep(0);
                      }}
                      className="w-full h-full"
                    >
                      <div className="w-20 h-20 rounded-[1.5rem] bg-white/10 flex items-center justify-center mb-6 mx-auto group-hover:bg-blue-600 transition-all text-2xl">
                        <i className="fas fa-redo-alt"></i>
                      </div>
                      <span className="text-xs font-black uppercase tracking-[0.4em] block">Clear & Reset</span>
                    </button>
                 </div>
              </div>
            </div>

            <div className="flex justify-center gap-10 mt-16 no-print">
              <button 
                onClick={() => window.print()}
                className="bg-white border-4 border-gray-900 text-gray-900 px-16 py-6 rounded-3xl font-black uppercase tracking-widest text-sm hover:bg-gray-50 transition-all flex items-center gap-4 shadow-xl"
              >
                <i className="fas fa-file-pdf text-red-500"></i> Download PDF
              </button>
              <button 
                onClick={() => setStep(1)}
                className="bg-gray-900 text-white px-16 py-6 rounded-3xl font-black uppercase tracking-widest text-sm hover:bg-black transition-all flex items-center gap-4 shadow-2xl"
              >
                <i className="fas fa-pen-nib text-blue-400"></i> Edit Adjustments
              </button>
            </div>
          </div>
        );
      
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFDFD] text-gray-900 font-sans selection:bg-blue-100 selection:text-blue-900">
      <Header />
      <main className="max-w-7xl mx-auto">
        <div className="mb-20 flex justify-between items-center px-20 relative max-w-2xl mx-auto">
           {[0, 1, 2].map(i => (
             <div key={i} className="flex flex-col items-center flex-1 relative">
                <div className={`w-16 h-16 rounded-[1.5rem] flex items-center justify-center font-black z-10 transition-all duration-1000 ${step >= i ? 'bg-blue-600 text-white scale-125 shadow-2xl shadow-blue-300' : 'bg-white text-gray-200 border-4 border-gray-100'}`}>
                  {i + 1}
                </div>
                <span className={`text-[10px] uppercase font-black mt-6 tracking-[0.4em] transition-colors duration-1000 ${step >= i ? 'text-blue-600' : 'text-gray-200'}`}>
                   {i === 0 ? 'START' : i === 1 ? 'RECORDS' : 'AUDIT'}
                </span>
                {i < 2 && (
                  <div className={`absolute top-8 left-1/2 w-full h-[6px] -z-0 transition-all duration-1000 ${step > i ? 'bg-blue-600' : 'bg-gray-100'}`}></div>
                )}
             </div>
           ))}
        </div>
        {renderStep()}
      </main>
      <style dangerouslySetInnerHTML={{ __html: `
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@300;400;500;600;700&display=swap');
        
        body { font-family: 'Space Grotesk', sans-serif; }
        
        @keyframes fadeIn { 
          from { opacity: 0; transform: translateY(30px); filter: blur(10px); } 
          to { opacity: 1; transform: translateY(0); filter: blur(0); } 
        }
        @keyframes slideIn { 
          from { opacity: 0; transform: scale(0.8) translateY(50px); } 
          to { opacity: 1; transform: scale(1) translateY(0); } 
        }
        
        .animate-fadeIn { animation: fadeIn 0.8s cubic-bezier(0.19, 1, 0.22, 1) forwards; }
        .animate-slideIn { animation: slideIn 0.8s cubic-bezier(0.19, 1, 0.22, 1) forwards; }
        
        input[type="number"]::-webkit-inner-spin-button, input[type="number"]::-webkit-outer-spin-button { 
          -webkit-appearance: none; 
          margin: 0; 
        }
        
        @media print {
          .no-print { display: none !important; }
          body { background: white !important; padding: 0 !important; }
          .bg-white { border: none !important; box-shadow: none !important; }
          header { display: none !important; }
          .rounded-[4rem] { border-radius: 0 !important; }
          .shadow-2xl { box-shadow: none !important; }
          table { width: 100% !important; border: 4px solid black !important; }
          th, td { border: 1px solid #ddd !important; }
        }
      `}} />
    </div>
  );
};

export default App;
