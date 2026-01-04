// Local server URL
const API_URL = 'http://localhost:3000/api/search';

const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const downloadBtn = document.getElementById('downloadBtn');
const resultsContainer = document.getElementById('resultsContainer');
const loadingState = document.getElementById('loadingState');
const errorState = document.getElementById('errorState');
const errorMessage = document.getElementById('errorMessage');

let currentResults = []; // Store results for export

searchBtn.addEventListener('click', performSearch);
searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') performSearch();
});
downloadBtn.addEventListener('click', exportToExcel);

async function performSearch() {
    const query = searchInput.value.trim();
    if (!query) return;

    // UI Updates
    showLoading(true);
    resultsContainer.innerHTML = '';
    errorState.classList.add('hidden');
    downloadBtn.disabled = true;
    currentResults = [];

    const MAX_RESULTS = 100;
    let start = 0;

    try {
        while (currentResults.length < MAX_RESULTS) {
            // Update loading text
            loadingState.querySelector('p').textContent = `Scraping leads... (${currentResults.length}/${MAX_RESULTS})`;

            const url = `${API_URL}?query=${encodeURIComponent(query)}&start=${start}`;

            const response = await fetch(url);
            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to fetch results');
            }

            if (data.error) {
                if (data.error.includes("Google hasn't returned any results")) {
                    console.warn('End of results reached via API message.');
                    break; // Treat as end of results
                }
                throw new Error(data.error);
            }

            const newResults = data.local_results || [];

            if (newResults.length === 0) {
                break; // No more results
            }

            // Append and render new batch
            currentResults = [...currentResults, ...newResults];
            renderResults(newResults, start === 0); // Clear container only on first batch

            // Prepare for next page (Results are usually paginated by 20)
            start += 20;

            // Optional: Add a small delay to be polite to the API/proxy
            await new Promise(r => setTimeout(r, 1000));
        }

        if (currentResults.length > 0) {
            downloadBtn.disabled = false;
        } else {
            renderResults([], true); // Show "No results" if completely empty
        }

    } catch (error) {
        console.error(error);
        // Only show error to user if we have 0 results.
        // If we have some results but failed on page 2, just stop and let user download what we have.
        if (currentResults.length === 0) {
            showError(error.message || 'Failed to fetch leads. Ensure server.js is running.');
        } else {
            // We have some results, enable download button despite partial error
            downloadBtn.disabled = false;
        }
    } finally {
        showLoading(false);
    }
}

function renderResults(results, clear = true) {
    if (clear) {
        resultsContainer.innerHTML = '';
    }

    if (results.length === 0 && clear) {
        resultsContainer.innerHTML = '<div style="grid-column: 1/-1; text-align: center; color: #cbd5e1;">No results found.</div>';
        return;
    }

    results.forEach(place => {
        const card = document.createElement('div');
        card.className = 'lead-card';

        const name = place.title || 'Unknown Business';
        const type = place.type || 'Business';
        const address = place.address || 'No address provided';
        const phone = place.phone || 'No phone';
        const website = place.website;
        const rating = place.rating || '-';
        const reviews = place.reviews || 0;

        card.innerHTML = `
            ${rating !== '-' ? `<div class="rating-badge"><i class="fa-solid fa-star"></i> ${rating} (${reviews})</div>` : ''}
            <div class="lead-type">${type}</div>
            <h3 class="lead-name">${name}</h3>
            
            <div class="lead-info">
                <i class="fa-solid fa-location-dot"></i>
                <span>${address}</span>
            </div>
            
            <div class="lead-info">
                <i class="fa-solid fa-phone"></i>
                <span>${phone}</span>
            </div>
            
            ${website ? `
            <div class="lead-info">
                <i class="fa-solid fa-globe"></i>
                <a href="${website}" target="_blank" rel="noopener noreferrer">Visit Website</a>
            </div>
            ` : ''}
        `;

        resultsContainer.appendChild(card);
    });
}

function exportToExcel() {
    if (currentResults.length === 0) return;

    // Create CSV content
    const headers = ['Name', 'Type', 'Address', 'Phone', 'Website', 'Rating', 'Reviews'];
    const rows = currentResults.map(place => [
        `"${(place.title || '').replace(/"/g, '""')}"`,
        `"${(place.type || '').replace(/"/g, '""')}"`,
        `"${(place.address || '').replace(/"/g, '""')}"`,
        `"${(place.phone || '').replace(/"/g, '""')}"`,
        `"${(place.website || '').replace(/"/g, '""')}"`,
        place.rating || '',
        place.reviews || 0
    ]);

    const csvContent = [
        headers.join(','),
        ...rows.map(row => row.join(','))
    ].join('\n');

    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `leads_${new Date().toISOString().slice(0, 10)}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

function showLoading(isLoading) {
    if (isLoading) {
        loadingState.classList.remove('hidden');
        searchBtn.disabled = true;
        searchBtn.style.opacity = '0.7';
    } else {
        loadingState.classList.add('hidden');
        searchBtn.disabled = false;
        searchBtn.style.opacity = '1';
    }
}

function showError(msg) {
    errorState.classList.remove('hidden');
    errorMessage.textContent = msg;
}
