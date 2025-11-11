// frontend/assets/js/app.js

const API_URL = 'http://localhost/gestor-atividades/backend/api';

document.addEventListener('DOMContentLoaded', () => {
    // VARIÁVEIS DE ELEMENTOS GLOBAIS
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const showRegisterLink = document.getElementById('show-register');
    const showLoginLink = document.getElementById('show-login');
    const loginMessage = document.getElementById('login-message');
    const registerMessage = document.getElementById('register-message');
    const generalMessage = document.getElementById('message');
    const activityList = document.getElementById('activity-list');
    const modal = document.getElementById('activity-modal');
    const closeModal = modal ? modal.querySelector('.close-button') : null;
    const activityForm = document.getElementById('activity-form');
    const modalTitle = document.getElementById('modal-title');
    const activityIdInput = document.getElementById('activity-id');
    const titleInput = document.getElementById('activity-title');
    const descInput = document.getElementById('activity-description');
    const dueDateInput = document.getElementById('activity-due-date');
    const statusInput = document.getElementById('activity-status');
    const createActivityBtn = document.getElementById('create-activity-btn');
    const filterSelect = document.getElementById('filter-select');

    // Variáveis do Modal de Reprogramação
    const reprogramModal = document.getElementById('reprogram-modal');
    const closeReprogramModal = document.getElementById('close-reprogram-modal');
    const reprogramForm = document.getElementById('reprogram-form');
    const reprogramActivityId = document.getElementById('reprogram-activity-id');
    const newDueDateInput = document.getElementById('new-due-date');
    let activityToReprogram = {}; // Variável para armazenar a atividade completa
    
    // Token de autenticação
    const token = localStorage.getItem('jwt');
    
    // --- NOVO: Configura data mínima para o campo de reagendamento (UX) ---
    if (newDueDateInput) {
        // Obtém a data de hoje no formato YYYY-MM-DD
        const today = new Date().toISOString().split('T')[0];
        
        // Define a data mínima que pode ser selecionada
        newDueDateInput.setAttribute('min', today);
    }
    // ----------------------------------------------------------------------


    // ===== Autenticação (index.html) =====
    if (loginForm && registerForm) {
        showRegisterLink.addEventListener('click', e => { 
            e.preventDefault(); 
            loginForm.style.display='none'; 
            registerForm.style.display='block'; 
            generalMessage.textContent = ''; 
        });
        showLoginLink.addEventListener('click', e => { 
            e.preventDefault(); 
            loginForm.style.display='block'; 
            registerForm.style.display='none'; 
            generalMessage.textContent = ''; 
        });

        loginForm.addEventListener('submit', async e => {
            e.preventDefault();
            const username = document.getElementById('login-username').value;
            const password = document.getElementById('login-password').value;
            
            try {
                const res = await fetch(`${API_URL}/auth.php?action=login`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username, password })
                });
                const data = await res.json();
                
                loginMessage.textContent = data.message;
                loginMessage.style.color = res.ok ? 'green' : 'red';

                if (res.ok && data.jwt) { 
                    localStorage.setItem('jwt', data.jwt); 
                    setTimeout(() => window.location.href = 'main.html', 100); 
                }
            } catch (error) {
                console.error("Erro no login:", error);
                loginMessage.textContent = "Erro de conexão ou servidor.";
                loginMessage.style.color = 'red';
            }
        });

        registerForm.addEventListener('submit', async e => {
            e.preventDefault();
            const first_name = document.getElementById('reg-firstname').value;
            const last_name = document.getElementById('reg-lastname').value;
            const birth_date = document.getElementById('reg-birthdate').value;
            const username = document.getElementById('reg-username').value;
            const password = document.getElementById('reg-password').value;

            try {
                const res = await fetch(`${API_URL}/auth.php?action=register`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ first_name, last_name, birth_date, username, password })
                });
                const data = await res.json();
                
                registerMessage.textContent = data.message;
                registerMessage.style.color = res.ok ? 'green' : 'red';
                
                if (res.ok) { 
                    setTimeout(() => { 
                        loginForm.style.display = 'block'; 
                        registerForm.style.display = 'none'; 
                        registerMessage.textContent = ''; 
                        document.getElementById('reg-firstname').value = '';
                        document.getElementById('reg-lastname').value = '';
                        document.getElementById('reg-birthdate').value = '';
                        document.getElementById('reg-username').value = '';
                        document.getElementById('reg-password').value = '';
                    }, 2000);
                }
            } catch (error) {
                console.error("Erro no registro:", error);
                registerMessage.textContent = "Erro de conexão ou servidor.";
                registerMessage.style.color = 'red';
            }
        });
    }

    // ===== Lógica para main.html =====
    
    if (window.location.pathname.endsWith('main.html') && !token) {
        window.location.href = 'index.html';
    }

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => { 
            localStorage.removeItem('jwt'); 
            window.location.href = 'index.html'; 
        });
    }

    const creditsBtn = document.getElementById('credits-btn');
    if (creditsBtn) {
        creditsBtn.addEventListener('click', () => {
            window.location.href = 'credits.html';
        });
    }

    // ===== FUNÇÃO DE FILTRAGEM =====
    function filterActivities() {
        if (!activityList) return; 
        
        const selectedStatus = filterSelect.value; 
        
        const activityItems = activityList.querySelectorAll('.activity-item'); 
        
        activityItems.forEach(item => {
            const isPendente = item.classList.contains('status-pendente');
            const isConcluida = item.classList.contains('status-concluída');
            const isExpirada = item.classList.contains('status-expirada'); 
            
            item.style.display = 'none'; 
            
            if (selectedStatus === 'all') {
                item.style.display = 'block';
            } 
            else if (selectedStatus === 'expirada' && isExpirada) {
                item.style.display = 'block';
            } 
            else if (selectedStatus === 'pendente' && (isPendente || isExpirada)) { // Pendentes + Expiradas
                item.style.display = 'block';
            }
            else if (selectedStatus === 'concluída' && isConcluida) {
                item.style.display = 'block';
            } 
        });
    }
    
    // Lógica para aplicar o filtro ao mudar a seleção
    if (filterSelect) {
        filterSelect.addEventListener('change', filterActivities);
    }
    

    const showModal = (title, activity = {}) => {
        modalTitle.textContent = title;
        activityIdInput.value = activity.id || '';
        titleInput.value = activity.title || '';
        descInput.value = activity.description || '';
        dueDateInput.value = activity.due_date ? activity.due_date.split(' ')[0] : '';
        if (activity.status) {
            statusInput.value = activity.status;
        } else {
            statusInput.value = 'pendente';
        }
        modal.style.display = 'block';
    };

    // Função para abrir o modal de reprogramação
    const showReprogramModal = (activity) => {
        activityToReprogram = activity; // Salva a atividade completa
        reprogramActivityId.value = activity.id;
        
        // Preenche com a data atual. 
        // Usamos a data de hoje para ser o valor padrão, já que a data anterior está expirada.
        const today = new Date().toISOString().split('T')[0];
        newDueDateInput.value = today;
        
        reprogramModal.style.display = 'block';
    };

    if (closeModal) {
        closeModal.addEventListener('click', () => modal.style.display = 'none');
    }
    if (modal) {
        window.addEventListener('click', e => { 
            if (e.target === modal) modal.style.display = 'none'; 
        });
    }
    
    // Lógica para fechar o novo modal de Reprogramação
    if (closeReprogramModal) {
        closeReprogramModal.addEventListener('click', () => reprogramModal.style.display = 'none');
    }
    if (reprogramModal) {
        window.addEventListener('click', e => { 
            if (e.target === reprogramModal) reprogramModal.style.display = 'none'; 
        });
    }

    // ===== FUNÇÃO DE ALERTAS =====
    function checkActivityAlerts(activities) {
        const hoje = new Date();
        hoje.setHours(0, 0, 0, 0); // Zera horas para comparação de dia
        
        const expiradas = activities.filter(a => {
            const dataAtividade = new Date(a.due_date);
            dataAtividade.setHours(0, 0, 0, 0);
            return dataAtividade < hoje && a.status !== 'concluída';
        });
        
        const pendentes = activities.filter(a => a.status === 'pendente' && new Date(a.due_date) >= hoje);

        const oldAlert = document.getElementById('activity-alert');
        if (oldAlert) oldAlert.remove();

        const alertDiv = document.createElement('div');
        alertDiv.id = 'activity-alert';
        alertDiv.classList.add('alerta'); 

        let mensagem = '';

        if (pendentes.length > 0) {
            mensagem += `🔴 ${pendentes.length} atividade(s) pendentes. `;
        }
        
        if (expiradas.length > 0) {
            mensagem += `⏰ ${expiradas.length} atividade(s) com data expirada!`;
            alertDiv.classList.add('expirada'); 
        }
        
        mensagem = mensagem.trim();

        if (mensagem) {
            alertDiv.textContent = mensagem;
            activityList.parentElement.insertBefore(alertDiv, activityList);
        }
    }
    // ======================================

    // ===== FUNÇÃO PARA BUSCAR E RENDERIZAR ATIVIDADES =====
    const fetchActivities = async () => {
        if (!token) return;

        try {
            const res = await fetch(`${API_URL}/activities.php`, { 
                headers: { Authorization: `Bearer ${token}` } 
            });
            
            if (res.status === 401) {
                alert("Sua sessão expirou. Por favor, faça login novamente.");
                localStorage.removeItem('jwt');
                window.location.href = 'index.html';
                return;
            }

            const data = await res.json();
            activityList.innerHTML = '';

            if (data.length === 0) {
                activityList.innerHTML = '<p>Nenhuma atividade encontrada. Crie uma nova!</p>';
                const oldAlert = document.getElementById('activity-alert');
                if (oldAlert) oldAlert.remove();
                return;
            }
            
            // Ordenar as atividades
            data.sort((a, b) => {
                const hoje = new Date();
                const aExpirou = new Date(a.due_date) < hoje && a.status !== 'concluída';
                const bExpirou = new Date(b.due_date) < hoje && b.status !== 'concluída';
                
                if (aExpirou && !bExpirou) return -1;
                if (!aExpirou && bExpirou) return 1;
                
                if (a.status === 'concluída' && b.status !== 'concluída') return 1;
                if (a.status !== 'concluída' && b.status === 'concluída') return -1;
                
                return 0;
            });

            checkActivityAlerts(data);
            
            // --- NOVO: Obtém a data de hoje em formato YYYY-MM-DD para comparação ---
            const todayString = new Date().toISOString().split('T')[0];
            // -----------------------------------------------------------------------

            data.forEach(act => {
                const li = document.createElement('li');
                const dataFormatada = act.due_date.split(' ')[0].split('-').reverse().join('/');
                const activityDateString = act.due_date.split(' ')[0]; // YYYY-MM-DD para comparação

                const hoje = new Date();
                const dataAtividade = new Date(act.due_date);
                const expirou = dataAtividade < hoje && act.status !== 'concluída';
                
                // --- NOVO: Lógica para "Expira Hoje!" ---
                const isExpiringSoon = act.status === 'pendente' && activityDateString === todayString;
                // Mensagem com estilo para destaque
                const expiringSoonMessage = isExpiringSoon 
                    ? `<span class="expiring-soon-msg" style="color: orange; font-weight: bold; margin-left: 10px;">(Expira Hoje!)</span>` 
                    : '';
                // ----------------------------------------

                li.classList.add("activity-item", `status-${act.status}`);
                
                if (expirou) {
                    li.classList.add("status-expirada"); 
                }
                
                li.innerHTML = `
                    <div class="activity-line">
                        <div class="activity-info">
                            <strong>${act.title}</strong> - ${dataFormatada}${expiringSoonMessage}
                            ${expirou ? `<button class="reprogram-btn" data-id="${act.id}">Reagendar</button>` : ''}
                        </div>
                        <div class="activity-actions">
                            <span class="status ${act.status === 'concluída' ? 'concluida' : 'pendente'}">${act.status.toUpperCase()}</span>
                            <button class="edit-btn" data-id="${act.id}">Editar</button>
                            <button class="delete-btn" data-id="${act.id}">Excluir</button>
                        </div>
                    </div>
                    
                    <div class="activity-description" data-id="${act.id}" title="${act.description.replace(/"/g, '&quot;') || 'Clique para ver a descrição completa'}">
                        ${act.description || 'Sem descrição.'}
                    </div>
                `;


                // Eventos de botões
                li.querySelector('.edit-btn').addEventListener('click', () => showModal('Editar Atividade', act));
                li.querySelector('.activity-description').addEventListener('click', () => showModal('Editar Atividade', act));
                
                li.querySelector('.delete-btn').addEventListener('click', async () => {
                    if (confirm(`Tem certeza que deseja excluir a atividade "${act.title}"?`)) {
                        await fetch(`${API_URL}/activities.php?id=${act.id}`, {
                            method: 'DELETE', 
                            headers: { Authorization: `Bearer ${token}` }
                        });
                        fetchActivities().then(() => filterActivities()); 
                    }
                });

                // Reprogramar data
                if (expirou) {
                    li.querySelector('.reprogram-btn').addEventListener('click', () => {
                        showReprogramModal(act); 
                    });
                }
                
                activityList.appendChild(li);
            });
            
            filterActivities(); 

        } catch (error) {
            console.error("Erro ao buscar atividades:", error);
            activityList.innerHTML = '<p style="color:red;">Erro ao carregar atividades.</p>';
        }
    };

    if (window.location.pathname.endsWith('main.html') && token) {
        fetchActivities();
    }

    // ===== Formulário de criação/edição (COM VALIDAÇÃO DE DATA RETROATIVA) =====
    if (activityForm) {
        activityForm.addEventListener('submit', async e => {
            e.preventDefault();
            const id = activityIdInput.value;
            const method = id ? 'PUT' : 'POST';
            
            const dateString = dueDateInput.value;
            
            // --- 🚨 VALIDAÇÃO DE DATA RETROATIVA NO FORMULÁRIO PRINCIPAL ---
            const novaDataStr = dateString;
            const hoje = new Date();
            
            // 1. Prepara a data de hoje (apenas dia, sem considerar horas)
            hoje.setHours(0, 0, 0, 0); 
            
            // 2. Prepara a nova data (apenas dia, sem considerar horas)
            const novaData = new Date(novaDataStr + 'T00:00:00'); 

            // VALIDAÇÃO CRÍTICA: Bloqueia datas retroativas
            if (novaData < hoje) {
                
                // Permite o envio se o status for 'concluída'
                if (statusInput.value !== 'concluída') {
                    alert('❌ Erro: A data limite não pode ser retroativa. Por favor, selecione a data de hoje ou uma data futura.');
                    return; // Impede o envio do formulário
                }
            } 
            // ------------------------------------------------------------------

            // CÁLCULO DE FUSO HORÁRIO (necessário para enviar data correta para o backend)
            const localDate = new Date(dateString); 
            const offsetMinutes = localDate.getTimezoneOffset(); 
            const correctedDate = new Date(localDate.getTime() + (offsetMinutes * 60 * 1000));
            const finalDateToSend = correctedDate.toISOString().split('T')[0];
            
            const body = {
                id: id || undefined,
                title: titleInput.value,
                description: descInput.value,
                due_date: finalDateToSend, 
                status: statusInput.value
            };
            
            try {
                const res = await fetch(`${API_URL}/activities.php`, {
                    method,
                    headers: { 
                        'Content-Type': 'application/json', 
                        Authorization: `Bearer ${token}` 
                    },
                    body: JSON.stringify(body)
                });

                if (res.status === 401) {
                    alert("Sua sessão expirou. Por favor, faça login novamente.");
                    localStorage.removeItem('jwt');
                    window.location.href = 'index.html';
                    return;
                }

                if (!res.ok) {
                    const errorData = await res.json();
                    alert(errorData.message);
                    return;
                }

                const data = await res.json();
                alert(data.message);

                modal.style.display = 'none';
                fetchActivities().then(() => filterActivities());

            } catch (error) {
                console.error("Erro ao salvar atividade:", error);
                alert("Erro ao salvar atividade. Verifique a conexão.");
            }
        });
    }
    
    // ===== Formulário de REPROGRAMAÇÃO (Com Validação Atualizada) =====
    if (reprogramForm) {
        reprogramForm.addEventListener('submit', async e => {
            e.preventDefault();
            
            const novaDataStr = newDueDateInput.value;
            const hoje = new Date();
            
            // 1. Prepara a data de hoje (apenas dia, sem considerar horas)
            hoje.setHours(0, 0, 0, 0); 
            
            // 2. Prepara a nova data (apenas dia, sem considerar horas)
            // 'T00:00:00' garante que a data seja interpretada como o início daquele dia, evitando problemas de timezone.
            const novaData = new Date(novaDataStr + 'T00:00:00'); 

            // 🚨 VALIDAÇÃO CRÍTICA: Bloqueia datas retroativas (novaData < hoje)
            if (novaData < hoje) {
                
                alert('❌ Erro de Reagendamento: Não é possível reagendar uma atividade para uma data retroativa. Por favor, selecione a data de hoje ou uma data futura.');
                
                // Impede o envio do formulário
                return; 
            } 
            
            // --- SE A DATA É VÁLIDA (Hoje ou Futura), CONTINUA COM O ENVIO ---

            const localDate = new Date(novaDataStr); 
            const offsetMinutes = localDate.getTimezoneOffset(); 
            const correctedDate = new Date(localDate.getTime() + (offsetMinutes * 60 * 1000));
            const finalDateToSend = correctedDate.toISOString().split('T')[0];
            
            const body = {
                id: activityToReprogram.id,
                title: activityToReprogram.title,
                description: activityToReprogram.description,
                due_date: finalDateToSend, // Usa a data validada
                status: activityToReprogram.status
            };
            
            try {
                const res = await fetch(`${API_URL}/activities.php`, {
                    method: 'PUT',
                    headers: { 
                        'Content-Type': 'application/json', 
                        Authorization: `Bearer ${token}` 
                    },
                    body: JSON.stringify(body)
                });
                
                if (res.status === 401) {
                    alert("Sua sessão expirou. Por favor, faça login novamente.");
                    localStorage.removeItem('jwt');
                    window.location.href = 'index.html';
                    return;
                }

                if (!res.ok) {
                    const errorData = await res.json();
                    alert("Erro ao reprogramar: " + errorData.message);
                    return;
                }
                
                const data = await res.json();
                alert(data.message);
                
                reprogramModal.style.display = 'none';
                fetchActivities().then(() => filterActivities());
                
            } catch (error) {
                console.error("Erro ao reprogramar atividade:", error);
                alert("Erro ao reprogramar atividade. Verifique a conexão.");
            }
        });
    }

    if (createActivityBtn) {
        createActivityBtn.addEventListener('click', () => showModal('Nova Atividade'));
    }
});