// TimePicker JS
class TimeSelector {
    constructor() {
        this.selectedSlots = new Set();
        this.isSelecting = false;
        this.lastSelectedSlot = null;
        this.timeSlots = [];
        this.dates = [];
        this.timeLabels = [];
        
        this.init();
    }

    init() {
        this.generateTimeData();
        this.renderTimeGrid();
        this.bindEvents();
    }

    generateTimeData() {
        for (let day = 8; day <= 17; day++) {
            this.dates.push(`10/${day}`);
        }
        for (let hour = 9; hour < 22; hour++) {
            this.timeLabels.push(`${hour}:00`);
            this.timeLabels.push(`${hour}:30`);
        }
    }

    renderTimeGrid() {
        const timeGrid = document.getElementById('timeGrid');
        timeGrid.innerHTML = '';

        this.timeLabels.forEach((timeLabel, timeIndex) => {
            const timeRow = document.createElement('div');
            timeRow.className = 'flex border-b border-gray-200';
            const timeLabelDiv = document.createElement('div');
            timeLabelDiv.className = 'min-w-[100px] w-24 p-3 text-center text-sm font-medium text-gray-700 bg-gray-50 border-r border-gray-200 flex items-center justify-center';
            timeLabelDiv.textContent = timeLabel;
            timeRow.appendChild(timeLabelDiv);
            const timeSlotsDiv = document.createElement('div');
            timeSlotsDiv.className = 'flex flex-1';

            this.dates.forEach((date, dateIndex) => {
                const timeSlot = document.createElement('div');
                timeSlot.className = 'min-w-[80px] flex-1 h-12 border-r border-gray-200 cursor-pointer transition-all duration-200 bg-gray-50 hover:bg-gray-100 time-slot-hover flex items-center justify-center group relative';
                timeSlot.dataset.date = date;
                timeSlot.dataset.time = timeLabel;
                timeSlot.dataset.timeIndex = timeIndex;
                timeSlot.dataset.dateIndex = dateIndex;
                const slotId = `${date.replace('/', '')}_${timeLabel.replace(':', '')}`;
                timeSlot.dataset.slotId = slotId;
                const tooltip = document.createElement('div');
                tooltip.className = 'opacity-0 group-hover:opacity-100 absolute bg-gray-800 text-white text-xs px-2 py-1 rounded shadow-lg z-20 -mt-10 left-1/2 transform -translate-x-1/2 pointer-events-none transition-opacity duration-200';
                tooltip.textContent = `${date} ${timeLabel}`;
                timeSlot.appendChild(tooltip);

                timeSlotsDiv.appendChild(timeSlot);
                this.timeSlots.push(timeSlot);
            });

            timeRow.appendChild(timeSlotsDiv);
            timeGrid.appendChild(timeRow);
        });
        this.updateStats();
        // console.log('Time grid rendered with', document.querySelectorAll('.time-slot-hover').length, 'time slots');
    }

    bindEvents() {
        const timeGrid = document.getElementById('timeGrid');
        const submitBtn = document.getElementById('submitBtn');
        const modalOverlay = document.getElementById('modalOverlay');
        const closeBtn = document.getElementById('closeBtn');
        const copyBtn = document.getElementById('copyBtn');
    let startSlot = null;
    let dragMode = false;
    let pointerDown = false;
    let moved = false;
    this.forceSelectMode = false;
    this.dragAction = null;
    let longPressTimer = null;
    const LONG_PRESS_THRESHOLD = 400;

        const pointerIsSlot = (target) => target && target.classList && target.classList.contains('time-slot-hover');

        timeGrid.addEventListener('pointerdown', (e) => {
            if (!pointerIsSlot(e.target)) return;
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            e.preventDefault();
            pointerDown = true;
            moved = false;
            dragMode = false;
            startSlot = e.target;
            this.isSelecting = true;
            this.lastSelectedSlot = e.target;
            this.dragAction = null;
            if (e.target.setPointerCapture) {
                try { e.target.setPointerCapture(e.pointerId); } catch(_) {}
            }

            if (longPressTimer) clearTimeout(longPressTimer);
            longPressTimer = setTimeout(() => {
                if (pointerDown && !moved && !dragMode && startSlot) {
                    dragMode = true;
                    this.forceSelectMode = true;
                    this.dragAction = 'add';
                }
            }, LONG_PRESS_THRESHOLD);
        });

        timeGrid.addEventListener('pointermove', (e) => {
            if (!pointerDown || !this.isSelecting || !startSlot) return;
            if (!moved) {
                moved = true;
                dragMode = true;
                if (!this.dragAction) {
                    const startSelected = this.selectedSlots.has(startSlot.dataset.slotId);
                    this.dragAction = startSelected ? 'remove' : 'add';
                }
            }
            const el = document.elementFromPoint(e.clientX, e.clientY);
            if (dragMode && pointerIsSlot(el)) {
                this.selectRangeToSlot(el);
            }
        });

        const finishSelection = (cancel = false) => {
            if (!pointerDown) return;
            if (longPressTimer) { clearTimeout(longPressTimer); longPressTimer = null; }
            if (!moved && !dragMode && startSlot && !cancel) {
                this.toggleSlot(startSlot);
            } else if (dragMode) {
                this.clearSelectingClass();
                this.updateStats();
            }
            pointerDown = false;
            this.isSelecting = false;
            this.lastSelectedSlot = null;
            startSlot = null;
            dragMode = false;
            moved = false;
            this.forceSelectMode = false;
            this.dragAction = null;
        };

        timeGrid.addEventListener('pointerup', () => finishSelection(false));
        timeGrid.addEventListener('pointerleave', (e) => {
        });
        document.addEventListener('pointerup', () => finishSelection(false));
    document.addEventListener('pointercancel', () => finishSelection(true));
    timeGrid.addEventListener('contextmenu', (e) => e.preventDefault());
        timeGrid.addEventListener('selectstart', (e) => e.preventDefault());
        timeGrid.addEventListener('dragstart', (e) => e.preventDefault());
        submitBtn.addEventListener('click', () => this.handleSubmit());
        closeBtn.addEventListener('click', () => this.closeModal());
        modalOverlay.addEventListener('click', (e) => {
            if (e.target === modalOverlay) {
                this.closeModal();
            }
        });
        copyBtn.addEventListener('click', () => this.copyResult());
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
            }
        });
    }

    toggleSlot(slot) {
        console.log('toggleSlot called for:', slot.dataset.date, slot.dataset.time);
        const slotId = slot.dataset.slotId;
        if (this.selectedSlots.has(slotId)) {
            this.selectedSlots.delete(slotId);
            slot.classList.remove('bg-green-500', 'border-green-400', 'text-white', 'shadow-lg');
            slot.classList.add('bg-gray-50', 'hover:bg-gray-100');
        } else {
            this.selectedSlots.add(slotId);
            slot.classList.remove('bg-gray-50', 'hover:bg-gray-100');
            slot.classList.add('bg-green-500', 'border-green-400', 'text-white', 'shadow-lg');
        }
        this.updateStats();
    }

    updateStats() {
        const selectedCount = this.selectedSlots.size;
        const totalHours = selectedCount * 0.5;
        document.getElementById('selectedCount').textContent = selectedCount;
        document.getElementById('totalHours').textContent = totalHours.toFixed(1);
        if (document.getElementById('modalSelectedCount')) {
            document.getElementById('modalSelectedCount').textContent = selectedCount;
            document.getElementById('modalTotalHours').textContent = totalHours.toFixed(1) + 'h';
            const selectedDates = new Set();
            this.selectedSlots.forEach(slotId => {
                const slot = document.querySelector(`[data-slot-id="${slotId}"]`);
                if (slot) {
                    selectedDates.add(slot.dataset.date);
                }
            });
            document.getElementById('modalDateRange').textContent = selectedDates.size;
        }
    }

    clearAll() {
        this.selectedSlots.clear();
        document.querySelectorAll('.time-slot-hover').forEach(slot => {
            slot.classList.remove('bg-green-500', 'border-green-400', 'text-white', 'shadow-lg');
            slot.classList.add('bg-gray-50', 'hover:bg-gray-100');
        });
        this.updateStats();
    }

    selectRangeToSlot(targetSlot) {
        if (!this.lastSelectedSlot) return;
        const startTimeIndex = parseInt(this.lastSelectedSlot.dataset.timeIndex);
        const startDateIndex = parseInt(this.lastSelectedSlot.dataset.dateIndex);
        const endTimeIndex = parseInt(targetSlot.dataset.timeIndex);
        const endDateIndex = parseInt(targetSlot.dataset.dateIndex);
        this.clearSelectingClass();
        const minTimeIndex = Math.min(startTimeIndex, endTimeIndex);
        const maxTimeIndex = Math.max(startTimeIndex, endTimeIndex);
        const minDateIndex = Math.min(startDateIndex, endDateIndex);
        const maxDateIndex = Math.max(startDateIndex, endDateIndex);
    const wasLastSlotSelected = this.selectedSlots.has(this.lastSelectedSlot.dataset.slotId);
    const shouldSelect = this.forceSelectMode || this.dragAction === 'add' || (!this.dragAction && wasLastSlotSelected);
        for (let timeIdx = minTimeIndex; timeIdx <= maxTimeIndex; timeIdx++) {
            for (let dateIdx = minDateIndex; dateIdx <= maxDateIndex; dateIdx++) {
                const slot = document.querySelector(`[data-time-index="${timeIdx}"][data-date-index="${dateIdx}"]`);
                if (slot) {
                    const slotId = slot.dataset.slotId;
                    
                    if (shouldSelect) {
                        this.selectedSlots.add(slotId);
                        slot.classList.remove('bg-gray-50', 'hover:bg-gray-100');
                        slot.classList.add('bg-green-400', 'border-green-300', 'text-white', 'shadow-lg', 'scale-95');
                    } else {
                        this.selectedSlots.delete(slotId);
                        slot.classList.remove('bg-green-500', 'bg-green-400', 'border-green-400', 'border-green-300', 'text-white', 'shadow-lg');
                        slot.classList.add('bg-red-200', 'border-red-300', 'scale-95');
                    }
                }
            }
        }
    }

    clearSelectingClass() {
        document.querySelectorAll('.time-slot-hover').forEach(slot => {
            slot.classList.remove('scale-95', 'bg-green-400', 'bg-red-200', 'border-green-300', 'border-red-300');
            
            const slotId = slot.dataset.slotId;
            if (this.selectedSlots.has(slotId)) {
                slot.classList.remove('bg-gray-50', 'hover:bg-gray-100');
                slot.classList.add('bg-green-500', 'border-green-400', 'text-white', 'shadow-lg');
            } else {
                slot.classList.remove('bg-green-500', 'border-green-400', 'text-white', 'shadow-lg');
                slot.classList.add('bg-gray-50', 'hover:bg-gray-100');
            }
        });
    }

    handleSubmit() {
        if (this.selectedSlots.size === 0) {
            this.showToast('请先选择时间段', 'warning');
            return;
        }

        const resultText = this.generateResultText();
        document.getElementById('resultText').value = resultText;
        this.showModal();
    }

    generateResultText() {
        const selectedData = Array.from(this.selectedSlots).map(slotId => {
            const slot = document.querySelector(`[data-slot-id="${slotId}"]`);
            return {
                date: slot.dataset.date,
                time: slot.dataset.time,
                slotId: slotId
            };
        });
        selectedData.sort((a, b) => {
            const dateA = parseInt(a.date.split('/')[1]);
            const dateB = parseInt(b.date.split('/')[1]);
            if (dateA !== dateB) return dateA - dateB;
            
            const timeA = a.time.replace(':', '');
            const timeB = b.time.replace(':', '');
            return timeA.localeCompare(timeB);
        });
        return selectedData.map(item => {
            const day = parseInt(item.date.split('/')[1]);
            const [hour, minute] = item.time.split(':').map(Number);
            const dayLetter = String.fromCharCode(64 + day); // A=65, so 8->H(72)
            const timeIndex = (hour - 9) * 2 + (minute === 30 ? 1 : 0);
            const timeLetter1 = String.fromCharCode(65 + Math.floor(timeIndex / 26)); // A, B, C...
            const timeLetter2 = String.fromCharCode(65 + (timeIndex % 26)); // A-Z
            
            return `OCT${dayLetter}${timeLetter1}${timeLetter2}`;
        }).join(' ');
    }

    showModal() {
        const modal = document.getElementById('modalOverlay');
        modal.classList.remove('hidden');
        modal.classList.add('flex');
        document.body.style.overflow = 'hidden';
        this.updateStats();
    }

    closeModal() {
        const modal = document.getElementById('modalOverlay');
        modal.classList.add('hidden');
        modal.classList.remove('flex');
        document.body.style.overflow = '';
    }

    async copyResult() {
        const resultText = document.getElementById('resultText').value;
        
        try {
            await navigator.clipboard.writeText(resultText);
            this.showToast('已复制到剪贴板');
        } catch (err) {
            const textArea = document.getElementById('resultText');
            textArea.select();
            document.execCommand('copy');
            this.showToast('已复制到剪贴板');
        }
    }

    showToast(message, type = 'success') {
        const toast = document.getElementById('toast');
        const toastText = document.getElementById('toastText');
        toastText.textContent = message;
        toast.classList.remove('translate-y-20', 'opacity-0');
        toast.classList.add('translate-y-0', 'opacity-100');
        setTimeout(() => {
            toast.classList.remove('translate-y-0', 'opacity-100');
            toast.classList.add('translate-y-20', 'opacity-0');
        }, 3000);
    }
}

document.addEventListener('scroll', () => {
    const timeSelector = window.timeSelector;
    if (timeSelector) {
        timeSelector.isSelecting = false;
        timeSelector.clearSelectingClass();
    }
});

function clearAll() {
    if (window.timeSelector) {
        window.timeSelector.clearAll();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.timeSelector = new TimeSelector();
});

window.TimeSelector = TimeSelector;