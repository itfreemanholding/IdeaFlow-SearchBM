import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Dashboard from './components/Dashboard';
import SearchBM from './pages/SearchBM';
import CurrentBM from './pages/CurrentBM';
import AnalysisBM from './pages/AnalysisBM';
import ActionPlan from './pages/ActionPlan';
import NameIdeas from './pages/NameIdeas';
import CompareBM from './pages/CompareBM';

function App() {
  return (
    <Router>
      <div className="min-h-screen font-sans">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/search" element={<SearchBM />} />
          <Route path="/current-bm" element={<CurrentBM />} />
          <Route path="/analysis" element={<AnalysisBM />} />
          <Route path="/analysis/:bmId" element={<AnalysisBM />} />
          <Route path="/compare" element={<CompareBM />} />
          <Route path="/action-plan" element={<ActionPlan />} />
          <Route path="/action-plan/:bmId" element={<ActionPlan />} />
          <Route path="/name-ideas" element={<NameIdeas />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
