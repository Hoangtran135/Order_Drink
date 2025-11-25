async function apiCall(endpoint, options = {}) {
    const defaultOptions = {
        headers: {
            'Content-Type': 'application/json',
        },
        credentials: 'include'
    };

    try {
        const response = await fetch(`/api${endpoint}`, { ...defaultOptions, ...options });
        
        if (!response.ok) {
            let errorMessage = 'API call failed';
            try {
                const error = await response.json();
                errorMessage = error.message || errorMessage;
            } catch (e) {
                errorMessage = response.statusText || `HTTP ${response.status}`;
            }
            
            const error = new Error(errorMessage);
            error.status = response.status;
            throw error;
        }
        
        const data = await response.json();
        return data;
    } catch (error) {
        console.error(`API call error for ${endpoint}:`, error);
        throw error;
    }
}

