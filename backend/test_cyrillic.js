const axios = require('axios');
(async () => {
  try {
    const newId = 'тест-' + Date.now();
    console.log("Creating:", newId);
    
    // Create
    await axios.post('http://localhost:4005/api/search-categories', {
      id: newId,
      title: 'Тест',
      icon: 'List',
      color: 'slate',
      order_index: 99
    });
    console.log("Created successfully");
    
    // Delete
    await axios.delete(`http://localhost:4005/api/search-categories/${newId}`);
    console.log("Deleted successfully");
  } catch(e) {
    console.error("Error:", e.response ? e.response.data : e.message);
  }
})();
