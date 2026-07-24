import { useRef, useState } from "react";

type SortStatus = "idle" | "sorting" | "paused";

type Slice = {
	originalIndex: number;
	sourceX: number;
	width: number;
};

type Ref<T> = {
	current: T;
};

function sleep(ms: number) {
	return new Promise((resolve) => {
		setTimeout(resolve, ms);
	});
}

function displayImage(
	slice : Slice,
	idx : number,
	image : HTMLImageElement,
	context : CanvasRenderingContext2D,
	sliceSize : number,
	sliceLength : number,
	audioContext : AudioContext | null,
	audioBuffer : AudioBuffer | null,
	audioLength : number,
	audioGain : number,
	isPlayAudio : boolean,
){
	context.drawImage(
		image,
		slice.sourceX,0,
		slice.width,image.height,
		idx*sliceSize,0,
		slice.width,image.height
	);

	if(!audioContext || !audioBuffer || !isPlayAudio) return;

	const startAudio : number = slice.originalIndex * (audioBuffer.duration - audioLength) / sliceLength
	playAudioRange(audioContext,audioBuffer,startAudio,audioLength,audioGain)
}

function shuffleImage(
	slices : Slice[],
	context : CanvasRenderingContext2D, 
	image : HTMLImageElement,
	sliceSize : number,
	audioContext : AudioContext | null,
	audioBuffer : AudioBuffer | null,
	audioLength : number,
	audioGain : number,
	isPlayAudio : boolean,
){
	for (let i = slices.length - 1; i > 0; i--) {
		const randomIndex = Math.floor(Math.random() * (i + 1));
		[slices[i], slices[randomIndex]] = [slices[randomIndex], slices[i]];
		displayImage(
			slices[i],
			i,
			image,
			context,
			sliceSize,
			slices.length,
			audioContext,
			audioBuffer,
			audioLength,
			audioGain,
			isPlayAudio
		);
	}
}

function swapImage(
	slices : Slice[],
	i : number,
	j : number, 
	context : CanvasRenderingContext2D, 
	image : HTMLImageElement,
	sliceSize : number,
	audioContext : AudioContext | null,
	audioBuffer : AudioBuffer | null,
	audioLength : number,
	audioGain : number,
	isPlayAudio : boolean,
){
	[slices[i], slices[j]] = [slices[j], slices[i]];

	displayImage(
		slices[i],
		i,
		image,
		context,
		sliceSize,
		slices.length,
		audioContext,
		audioBuffer,
		audioLength,
		audioGain,
		isPlayAudio
	);
	displayImage(
		slices[j],
		j,
		image,
		context,
		sliceSize,
		slices.length,
		audioContext,
		audioBuffer,
		audioLength,
		audioGain,
		isPlayAudio
	);
}

async function bubbleSort(
	slices : Slice[],
	context : CanvasRenderingContext2D, 
	image : HTMLImageElement,
	sliceSize : number,
	sleepTime : number,
	audioContext : AudioContext | null,
	audioBuffer : AudioBuffer | null,
	audioLength : number,
	audioGain : number,
	isPausedRef : Ref<boolean>,
	isStoppedRef : Ref<boolean>,
	resumeResolveRef : Ref<(() => void) | null>,
): Promise<boolean>{
	for(let i = slices.length;0 < i;i--){
		for(let j = 0;j < i - 1;j++){
			if(isStoppedRef.current) return false;

			await waitWhilePaused(isPausedRef,resumeResolveRef);

			if(isStoppedRef.current) return false;

			if(slices[j].originalIndex > slices[j+1].originalIndex){
				swapImage(
					slices,
					j,
					j+1,
					context,
					image,
					sliceSize,
					audioContext,
					audioBuffer,
					audioLength,
					audioGain,
					true
				);
				await sleep(sleepTime);
			}
		}
	}

	return true;
}

async function insertionSort(
	slices : Slice[],
	context : CanvasRenderingContext2D, 
	image : HTMLImageElement,
	sliceSize : number,
	sleepTime : number,
	audioContext : AudioContext | null,
	audioBuffer : AudioBuffer | null,
	audioLength : number,
	audioGain : number,
	isPausedRef : Ref<boolean>,
	isStoppedRef : Ref<boolean>,
	resumeResolveRef : Ref<(() => void) | null>,
): Promise<boolean>{
	for (let i = 1; i < slices.length; i++) {
		let j;
		let tmp = slices[i];
		
		for (j = i - 1; j >= 0;j--) {
			if(isStoppedRef.current) return false;

			await waitWhilePaused(isPausedRef,resumeResolveRef);

			if(isStoppedRef.current) return false;

			if(tmp.originalIndex > slices[j].originalIndex) {
				break;
			} else {
				slices[j + 1] = slices[j]
				displayImage(
					slices[j+1],
					j+1,
					image,
					context,
					sliceSize,
					slices.length,
					audioContext,
					audioBuffer,
					audioLength,
					audioGain,
					true
				);
				await sleep(sleepTime);
			}
		}
		if(isStoppedRef.current) return false;

		await waitWhilePaused(isPausedRef,resumeResolveRef);

		if(isStoppedRef.current) return false;

		slices[j+1] = tmp;
		displayImage(
			slices[j+1],
			j+1,
			image,
			context,
			sliceSize,
			slices.length,
			audioContext,
			audioBuffer,
			audioLength,
			audioGain,
			true
		);
		await sleep(sleepTime);
		
	}
	return true;
}

async function selectionSort(
	slices : Slice[],
	context : CanvasRenderingContext2D, 
	image : HTMLImageElement,
	sliceSize : number,
	sleepTime : number,
	audioContext : AudioContext | null,
	audioBuffer : AudioBuffer | null,
	audioLength : number,
	audioGain : number,
	isPausedRef : Ref<boolean>,
	isStoppedRef : Ref<boolean>,
	resumeResolveRef : Ref<(() => void) | null>,
): Promise<boolean>{
	for(let i = 0;i < slices.length - 1;i++){
		let minSliceIndex = i;
		for(let j = i+1;j < slices.length;j++){
			if(isStoppedRef.current) return false;

			await waitWhilePaused(isPausedRef,resumeResolveRef);

			if(isStoppedRef.current) return false;

			if(slices[j].originalIndex < slices[minSliceIndex].originalIndex){
				minSliceIndex = j;
				if(!audioBuffer || !audioContext)continue;
				const startAudio : number = slices[j].originalIndex * (audioBuffer.duration - audioLength) / slices.length;
				playAudioRange(audioContext,audioBuffer,startAudio,audioLength,audioGain);
				await sleep(sleepTime);
			}
		}

		if(i != minSliceIndex){
			swapImage(					
					slices,
					i,
					minSliceIndex,
					context,
					image,
					sliceSize,
					audioContext,
					audioBuffer,
					audioLength,
					audioGain,
					true
				)
		}
	}

	return true;
}

async function shouldStopSort(
	isPausedRef : Ref<boolean>,
	isStoppedRef : Ref<boolean>,
	resumeResolveRef : Ref<(() => void) | null>,
): Promise<boolean>{
	if(isStoppedRef.current) return true;

	await waitWhilePaused(isPausedRef,resumeResolveRef);

	return isStoppedRef.current;
}

async function mergeSort(
	slices : Slice[],
	context : CanvasRenderingContext2D, 
	image : HTMLImageElement,
	sliceSize : number,
	sleepTime : number,
	audioContext : AudioContext | null,
	audioBuffer : AudioBuffer | null,
	audioLength : number,
	audioGain : number,
	isPausedRef : Ref<boolean>,
	isStoppedRef : Ref<boolean>,
	resumeResolveRef : Ref<(() => void) | null>,
): Promise<boolean>{
	return mergeSortRange(
		slices,
		0,
		slices.length,
		context,
		image,
		sliceSize,
		sleepTime,
		audioContext,
		audioBuffer,
		audioLength,
		audioGain,
		isPausedRef,
		isStoppedRef,
		resumeResolveRef
	);
}

async function mergeSortRange(
	slices : Slice[],
	start : number,
	end : number,
	context : CanvasRenderingContext2D, 
	image : HTMLImageElement,
	sliceSize : number,
	sleepTime : number,
	audioContext : AudioContext | null,
	audioBuffer : AudioBuffer | null,
	audioLength : number,
	audioGain : number,
	isPausedRef : Ref<boolean>,
	isStoppedRef : Ref<boolean>,
	resumeResolveRef : Ref<(() => void) | null>,
): Promise<boolean>{
	if(end - start <= 1) return true;

	const middle = Math.floor((start + end) / 2);

	const leftCompleted = await mergeSortRange(
		slices,
		start,
		middle,
		context,
		image,
		sliceSize,
		sleepTime,
		audioContext,
		audioBuffer,
		audioLength,
		audioGain,
		isPausedRef,
		isStoppedRef,
		resumeResolveRef
	);

	if(!leftCompleted) return false;

	const rightCompleted = await mergeSortRange(
		slices,
		middle,
		end,
		context,
		image,
		sliceSize,
		sleepTime,
		audioContext,
		audioBuffer,
		audioLength,
		audioGain,
		isPausedRef,
		isStoppedRef,
		resumeResolveRef
	);

	if(!rightCompleted) return false;

	return mergeSlices(
		slices,
		start,
		middle,
		end,
		context,
		image,
		sliceSize,
		sleepTime,
		audioContext,
		audioBuffer,
		audioLength,
		audioGain,
		isPausedRef,
		isStoppedRef,
		resumeResolveRef
	);
}

async function mergeSlices(
	slices : Slice[],
	start : number,
	middle : number,
	end : number,
	context : CanvasRenderingContext2D, 
	image : HTMLImageElement,
	sliceSize : number,
	sleepTime : number,
	audioContext : AudioContext | null,
	audioBuffer : AudioBuffer | null,
	audioLength : number,
	audioGain : number,
	isPausedRef : Ref<boolean>,
	isStoppedRef : Ref<boolean>,
	resumeResolveRef : Ref<(() => void) | null>,
): Promise<boolean>{
	const left = slices.slice(start,middle);
	const right = slices.slice(middle,end);
	let leftIndex = 0;
	let rightIndex = 0;
	let writeIndex = start;

	while(leftIndex < left.length && rightIndex < right.length){
		if(await shouldStopSort(isPausedRef,isStoppedRef,resumeResolveRef)) return false;

		if(left[leftIndex].originalIndex <= right[rightIndex].originalIndex){
			slices[writeIndex] = left[leftIndex];
			leftIndex++;
		}else{
			slices[writeIndex] = right[rightIndex];
			rightIndex++;
		}

		displayImage(
			slices[writeIndex],
			writeIndex,
			image,
			context,
			sliceSize,
			slices.length,
			audioContext,
			audioBuffer,
			audioLength,
			audioGain,
			true
		);
		await sleep(sleepTime);
		writeIndex++;
	}

	while(leftIndex < left.length){
		if(await shouldStopSort(isPausedRef,isStoppedRef,resumeResolveRef)) return false;

		slices[writeIndex] = left[leftIndex];
		displayImage(
			slices[writeIndex],
			writeIndex,
			image,
			context,
			sliceSize,
			slices.length,
			audioContext,
			audioBuffer,
			audioLength,
			audioGain,
			true
		);
		await sleep(sleepTime);
		leftIndex++;
		writeIndex++;
	}

	while(rightIndex < right.length){
		if(await shouldStopSort(isPausedRef,isStoppedRef,resumeResolveRef)) return false;

		slices[writeIndex] = right[rightIndex];
		displayImage(
			slices[writeIndex],
			writeIndex,
			image,
			context,
			sliceSize,
			slices.length,
			audioContext,
			audioBuffer,
			audioLength,
			audioGain,
			true
		);
		await sleep(sleepTime);
		rightIndex++;
		writeIndex++;
	}

	return true;
}

async function quickSort(
	slices : Slice[],
	context : CanvasRenderingContext2D, 
	image : HTMLImageElement,
	sliceSize : number,
	sleepTime : number,
	audioContext : AudioContext | null,
	audioBuffer : AudioBuffer | null,
	audioLength : number,
	audioGain : number,
	isPausedRef : Ref<boolean>,
	isStoppedRef : Ref<boolean>,
	resumeResolveRef : Ref<(() => void) | null>,
): Promise<boolean>{
	return quickSortRange(
		slices,
		0,
		slices.length - 1,
		context,
		image,
		sliceSize,
		sleepTime,
		audioContext,
		audioBuffer,
		audioLength,
		audioGain,
		isPausedRef,
		isStoppedRef,
		resumeResolveRef
	);
}

async function quickSortRange(
	slices : Slice[],
	low : number,
	high : number,
	context : CanvasRenderingContext2D, 
	image : HTMLImageElement,
	sliceSize : number,
	sleepTime : number,
	audioContext : AudioContext | null,
	audioBuffer : AudioBuffer | null,
	audioLength : number,
	audioGain : number,
	isPausedRef : Ref<boolean>,
	isStoppedRef : Ref<boolean>,
	resumeResolveRef : Ref<(() => void) | null>,
): Promise<boolean>{
	if(low >= high) return true;

	const pivotIndex = await partitionSlices(
		slices,
		low,
		high,
		context,
		image,
		sliceSize,
		sleepTime,
		audioContext,
		audioBuffer,
		audioLength,
		audioGain,
		isPausedRef,
		isStoppedRef,
		resumeResolveRef
	);

	if(pivotIndex === null) return false;

	const leftCompleted = await quickSortRange(
		slices,
		low,
		pivotIndex - 1,
		context,
		image,
		sliceSize,
		sleepTime,
		audioContext,
		audioBuffer,
		audioLength,
		audioGain,
		isPausedRef,
		isStoppedRef,
		resumeResolveRef
	);

	if(!leftCompleted) return false;

	return quickSortRange(
		slices,
		pivotIndex + 1,
		high,
		context,
		image,
		sliceSize,
		sleepTime,
		audioContext,
		audioBuffer,
		audioLength,
		audioGain,
		isPausedRef,
		isStoppedRef,
		resumeResolveRef
	);
}

async function partitionSlices(
	slices : Slice[],
	low : number,
	high : number,
	context : CanvasRenderingContext2D, 
	image : HTMLImageElement,
	sliceSize : number,
	sleepTime : number,
	audioContext : AudioContext | null,
	audioBuffer : AudioBuffer | null,
	audioLength : number,
	audioGain : number,
	isPausedRef : Ref<boolean>,
	isStoppedRef : Ref<boolean>,
	resumeResolveRef : Ref<(() => void) | null>,
): Promise<number | null>{
	const pivot = slices[high].originalIndex;
	let smallerIndex = low - 1;

	for(let i = low;i < high;i++){
		if(await shouldStopSort(isPausedRef,isStoppedRef,resumeResolveRef)) return null;

		displayImage(
			slices[i],
			i,
			image,
			context,
			sliceSize,
			slices.length,
			audioContext,
			audioBuffer,
			audioLength,
			audioGain,
			true
		);
		await sleep(sleepTime);

		if(slices[i].originalIndex <= pivot){
			smallerIndex++;

			if(smallerIndex !== i){
				swapImage(
					slices,
					smallerIndex,
					i,
					context,
					image,
					sliceSize,
					audioContext,
					audioBuffer,
					audioLength,
					audioGain,
					true
				);
				await sleep(sleepTime);
			}
		}
	}

	if(await shouldStopSort(isPausedRef,isStoppedRef,resumeResolveRef)) return null;

	if(smallerIndex + 1 !== high){
		swapImage(
			slices,
			smallerIndex + 1,
			high,
			context,
			image,
			sliceSize,
			audioContext,
			audioBuffer,
			audioLength,
			audioGain,
			true
		);
		await sleep(sleepTime);
	}

	return smallerIndex + 1;
}

async function heapSort(
	slices : Slice[],
	context : CanvasRenderingContext2D, 
	image : HTMLImageElement,
	sliceSize : number,
	sleepTime : number,
	audioContext : AudioContext | null,
	audioBuffer : AudioBuffer | null,
	audioLength : number,
	audioGain : number,
	isPausedRef : Ref<boolean>,
	isStoppedRef : Ref<boolean>,
	resumeResolveRef : Ref<(() => void) | null>,
): Promise<boolean>{
	for(let i = Math.floor(slices.length / 2) - 1;i >= 0;i--){
		const isHeapCompleted = await heapify(
			slices,
			slices.length,
			i,
			context,
			image,
			sliceSize,
			sleepTime,
			audioContext,
			audioBuffer,
			audioLength,
			audioGain,
			isPausedRef,
			isStoppedRef,
			resumeResolveRef
		);

		if(!isHeapCompleted) return false;
	}

	for(let end = slices.length - 1;end > 0;end--){
		if(await shouldStopSort(isPausedRef,isStoppedRef,resumeResolveRef)) return false;

		swapImage(
			slices,
			0,
			end,
			context,
			image,
			sliceSize,
			audioContext,
			audioBuffer,
			audioLength,
			audioGain,
			true
		);
		await sleep(sleepTime);

		const isHeapCompleted = await heapify(
			slices,
			end,
			0,
			context,
			image,
			sliceSize,
			sleepTime,
			audioContext,
			audioBuffer,
			audioLength,
			audioGain,
			isPausedRef,
			isStoppedRef,
			resumeResolveRef
		);

		if(!isHeapCompleted) return false;
	}

	return true;
}

async function heapify(
	slices : Slice[],
	heapSize : number,
	rootIndex : number,
	context : CanvasRenderingContext2D, 
	image : HTMLImageElement,
	sliceSize : number,
	sleepTime : number,
	audioContext : AudioContext | null,
	audioBuffer : AudioBuffer | null,
	audioLength : number,
	audioGain : number,
	isPausedRef : Ref<boolean>,
	isStoppedRef : Ref<boolean>,
	resumeResolveRef : Ref<(() => void) | null>,
): Promise<boolean>{
	let currentIndex = rootIndex;

	while(true){
		if(await shouldStopSort(isPausedRef,isStoppedRef,resumeResolveRef)) return false;

		const leftIndex = currentIndex * 2 + 1;
		const rightIndex = currentIndex * 2 + 2;
		let largestIndex = currentIndex;

		if(leftIndex < heapSize){
			displayImage(
				slices[leftIndex],
				leftIndex,
				image,
				context,
				sliceSize,
				slices.length,
				audioContext,
				audioBuffer,
				audioLength,
				audioGain,
				true
			);
			await sleep(sleepTime);

			if(slices[leftIndex].originalIndex > slices[largestIndex].originalIndex){
				largestIndex = leftIndex;
			}
		}

		if(rightIndex < heapSize){
			displayImage(
				slices[rightIndex],
				rightIndex,
				image,
				context,
				sliceSize,
				slices.length,
				audioContext,
				audioBuffer,
				audioLength,
				audioGain,
				true
			);
			await sleep(sleepTime);

			if(slices[rightIndex].originalIndex > slices[largestIndex].originalIndex){
				largestIndex = rightIndex;
			}
		}

		if(largestIndex === currentIndex) break;

		swapImage(
			slices,
			currentIndex,
			largestIndex,
			context,
			image,
			sliceSize,
			audioContext,
			audioBuffer,
			audioLength,
			audioGain,
			true
		);
		await sleep(sleepTime);
		currentIndex = largestIndex;
	}

	return true;
}

async function shellSort(
	slices : Slice[],
	context : CanvasRenderingContext2D, 
	image : HTMLImageElement,
	sliceSize : number,
	sleepTime : number,
	audioContext : AudioContext | null,
	audioBuffer : AudioBuffer | null,
	audioLength : number,
	audioGain : number,
	isPausedRef : Ref<boolean>,
	isStoppedRef : Ref<boolean>,
	resumeResolveRef : Ref<(() => void) | null>,
): Promise<boolean>{
	for(let gap = Math.floor(slices.length / 2);gap > 0;gap = Math.floor(gap / 2)){
		for(let i = gap;i < slices.length;i++){
			const tmp = slices[i];
			let j = i;

			while(j >= gap && slices[j - gap].originalIndex > tmp.originalIndex){
				if(await shouldStopSort(isPausedRef,isStoppedRef,resumeResolveRef)) return false;

				slices[j] = slices[j - gap];
				displayImage(
					slices[j],
					j,
					image,
					context,
					sliceSize,
					slices.length,
					audioContext,
					audioBuffer,
					audioLength,
					audioGain,
					true
				);
				await sleep(sleepTime);
				j -= gap;
			}

			if(await shouldStopSort(isPausedRef,isStoppedRef,resumeResolveRef)) return false;

			slices[j] = tmp;
			displayImage(
				slices[j],
				j,
				image,
				context,
				sliceSize,
				slices.length,
				audioContext,
				audioBuffer,
				audioLength,
				audioGain,
				true
			);
			await sleep(sleepTime);
		}
	}

	return true;
}

function playAudioRange(
	audioContext: AudioContext,
	audioBuffer: AudioBuffer,
	start: number,
	duration: number,
	volume: number,
){
	const safeStart = Math.max(
		0,
		Math.min(start, audioBuffer.duration)
	);

	const safeDuration = Math.max(
		0,
		Math.min(duration, audioBuffer.duration - safeStart)
	);

	if (safeDuration <= 0) return;

	const source = audioContext.createBufferSource();
	const gain = audioContext.createGain();
	source.buffer = audioBuffer;
	gain.gain.value = volume;
	source.connect(gain);
	gain.connect(audioContext.destination);

	source.start(
		audioContext.currentTime,
		safeStart,
		safeDuration
	);
}

function waitWhilePaused(
	isPausedRef : Ref<boolean>,
	resumeResolveRef : Ref<(() => void) | null>
) {
	if (!isPausedRef.current) {
		return Promise.resolve();
	}

	return new Promise<void>((resolve) => {
		resumeResolveRef.current = resolve;
	});
}

function App() {
	const canvasRef = useRef<HTMLCanvasElement | null>(null);
	const contextRef = useRef<CanvasRenderingContext2D | null>(null);
	const imageRef = useRef<HTMLImageElement | null>(null);
	const slicesRef = useRef<Slice[]>([]);
	const sliceSizeRef = useRef(0);
	const audioContextRef = useRef<AudioContext | null>(null);
	const audioBufferRef = useRef<AudioBuffer | null>(null);
	const audioLengthRef = useRef<number>(0.32);
	const isPausedRef = useRef<boolean>(false);
	const isStoppedRef = useRef<boolean>(false);
	const isSortingRef = useRef<boolean>(false);
	const resumeResolveRef = useRef<(() => void) | null>(null);
	const [sortStatus, setSortStatus] = useState<SortStatus>("idle");
	const [sliceCount, setSliceCount] = useState<number>(100);
	const [sleepTime, setSleepTime] = useState<number>(1);
	const [audioGain, setAudioGain] = useState<number>(0.1);
	const algorithmRef = useRef("bubble");
	

  	const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];

		if (!file) return;

		const imageUrl = URL.createObjectURL(file);
		const image = new Image();

		image.onload = () => {
			imageRef.current = image;

			const canvas = canvasRef.current;
			if (!canvas) return;

			const context = canvas.getContext("2d");
			if (!context) return;

			contextRef.current = context;

			canvas.width = image.width;
			canvas.height = image.height;
    	
			sliceSizeRef.current = image.width/sliceCount;
			slicesRef.current = [];
			for(let i : number = 0; i < sliceCount; i++){
				slicesRef.current.push({
					originalIndex:	i,
					sourceX:	i*sliceSizeRef.current,
					width:	sliceSizeRef.current,
				});
			}

			shuffleImage(
				slicesRef.current,
				context,
				image,
				sliceSizeRef.current,
				audioContextRef.current,
				audioBufferRef.current,
				audioLengthRef.current,
				audioGain,
				false
			);

			URL.revokeObjectURL(imageUrl);
		};

		image.src = imageUrl;
  	};

	const handleAudioChange = async (
		event: React.ChangeEvent<HTMLInputElement>
	) => {
		const file = event.target.files?.[0];

		if (!file) return;

		const audioContext = new AudioContext();
		audioContextRef.current = audioContext;

		const arrayBuffer = await file.arrayBuffer();
		const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

		audioLengthRef.current = audioBuffer.duration*0.3;

		audioBufferRef.current = audioBuffer;
	};

	const rebuildSlicesAndShuffle = (nextSliceCount : number) => {
		const context = contextRef.current;
		const image = imageRef.current;

		if(!context || !image) return;

		sliceSizeRef.current = image.width / nextSliceCount;
		slicesRef.current = [];

		for(let i : number = 0; i < nextSliceCount; i++){
			slicesRef.current.push({
				originalIndex:	i,
				sourceX:	i * sliceSizeRef.current,
				width:	sliceSizeRef.current,
			});
		}

		shuffleImage(
			slicesRef.current,
			context,
			image,
			sliceSizeRef.current,
			audioContextRef.current,
			audioBufferRef.current,
			audioLengthRef.current,
			audioGain,
			false
		);
	};

	const handleSortButtonClick = async () => {
		if (sortStatus === "sorting") {
			isPausedRef.current = true;
			setSortStatus("paused");
			return;
		}

		if (sortStatus === "paused") {
			isPausedRef.current = false;

			if (resumeResolveRef.current) {
			resumeResolveRef.current();
			resumeResolveRef.current = null;
			}

			setSortStatus("sorting");
			return;
		}

		if (sortStatus === "idle") {
			const context = contextRef.current;
			const image = imageRef.current;

			if (!context || !image) return;
			if (isSortingRef.current) return;

			isSortingRef.current = true;
			isStoppedRef.current = false;
			isPausedRef.current = false;
			resumeResolveRef.current = null;
			setSortStatus("sorting");

			let isCompleted : boolean = false;
			switch(algorithmRef.current){
				case "bubble":
					isCompleted = await bubbleSort(
						slicesRef.current,
						context,
						image,
						sliceSizeRef.current,
						sleepTime,
						audioContextRef.current,
						audioBufferRef.current,
						audioLengthRef.current,
						audioGain,
						isPausedRef,
						isStoppedRef,
						resumeResolveRef
					);
					break;
				case "insertion":
					isCompleted = await insertionSort(
						slicesRef.current,
						context,
						image,
						sliceSizeRef.current,
						sleepTime,
						audioContextRef.current,
						audioBufferRef.current,
						audioLengthRef.current,
						audioGain,
						isPausedRef,
						isStoppedRef,
						resumeResolveRef
					);
					break;
				case "selection":
					isCompleted = await selectionSort(
						slicesRef.current,
						context,
						image,
						sliceSizeRef.current,
						sleepTime,
						audioContextRef.current,
						audioBufferRef.current,
						audioLengthRef.current,
						audioGain,
						isPausedRef,
						isStoppedRef,
						resumeResolveRef
					)
					break;
				case "merge":
					isCompleted = await mergeSort(
						slicesRef.current,
						context,
						image,
						sliceSizeRef.current,
						sleepTime,
						audioContextRef.current,
						audioBufferRef.current,
						audioLengthRef.current,
						audioGain,
						isPausedRef,
						isStoppedRef,
						resumeResolveRef
					);
					break;
				case "quick":
					isCompleted = await quickSort(
						slicesRef.current,
						context,
						image,
						sliceSizeRef.current,
						sleepTime,
						audioContextRef.current,
						audioBufferRef.current,
						audioLengthRef.current,
						audioGain,
						isPausedRef,
						isStoppedRef,
						resumeResolveRef
					);
					break;
				case "heap":
					isCompleted = await heapSort(
						slicesRef.current,
						context,
						image,
						sliceSizeRef.current,
						sleepTime,
						audioContextRef.current,
						audioBufferRef.current,
						audioLengthRef.current,
						audioGain,
						isPausedRef,
						isStoppedRef,
						resumeResolveRef
					);
					break;
				case "shell":
					isCompleted = await shellSort(
						slicesRef.current,
						context,
						image,
						sliceSizeRef.current,
						sleepTime,
						audioContextRef.current,
						audioBufferRef.current,
						audioLengthRef.current,
						audioGain,
						isPausedRef,
						isStoppedRef,
						resumeResolveRef
					);
					break;
				default:
					isCompleted = true;
					break;
			}

			isSortingRef.current = false;
			setSortStatus("idle");

			if (!isCompleted) return;

			const audioContext = audioContextRef.current;
			const audioBuffer = audioBufferRef.current;

			if (!audioContext || !audioBuffer) return;

			playAudioRange(
			audioContext,
			audioBuffer,
			0,
			audioBuffer.duration,
			audioGain * 3
			);
		}
	};

	const pageStyle : React.CSSProperties = {
		minHeight: "100vh",
		boxSizing: "border-box",
		padding: "16px",
		fontFamily: "'Segoe UI', system-ui, -apple-system, BlinkMacSystemFont, 'Yu Gothic', 'Meiryo', sans-serif",
		color: "#111827",
		backgroundColor: "#f8fafc",
	};

	const toolbarStyle : React.CSSProperties = {
		display: "flex",
		flexWrap: "wrap",
		gap: "8px",
		alignItems: "center",
		marginTop: "12px",
		marginBottom: "12px",
	};

	const formControlStyle : React.CSSProperties = {
		font: "inherit",
	};

	const rangePanelStyle : React.CSSProperties = {
		display: "grid",
		gap: "8px",
		maxWidth: "520px",
		marginBottom: "16px",
	};

	const rangeLabelStyle : React.CSSProperties = {
		display: "grid",
		gridTemplateColumns: "140px minmax(180px, 1fr)",
		gap: "12px",
		alignItems: "center",
	};

	const rangeValueStyle : React.CSSProperties = {
		fontVariantNumeric: "tabular-nums",
		whiteSpace: "nowrap",
	};

	const rangeInputStyle : React.CSSProperties = {
		width: "100%",
	};

  	return (
    <div style={pageStyle}>
		<canvas
			ref={canvasRef}
			style={{
				display: "block",
				maxWidth: "100%",
				border: "1px solid #ccc",
			}}
		/>

		<div style={toolbarStyle}>
			<select
				style={formControlStyle}
				defaultValue="bubble"
				onChange={(event) => {
					algorithmRef.current = event.target.value;
					isStoppedRef.current = true;
					isPausedRef.current = false;

					if(resumeResolveRef.current){
						resumeResolveRef.current();
						resumeResolveRef.current = null;
					}

					isSortingRef.current = false;
					setSortStatus("idle");
				}}
			>
				<option value="bubble">バブルソート</option>
				<option value="insertion">挿入ソート</option>
				<option value="merge">マージソート</option>
				<option value="selection">選択ソート</option>
				<option value="quick">クイックソート</option>
				<option value="heap">ヒープソート</option>
				<option value="shell">シェルソート</option>
			</select>

			<button style={formControlStyle} onClick={handleSortButtonClick}>
				{sortStatus === "idle" && "スタート"}
				{sortStatus === "sorting" && "一時停止"}
				{sortStatus === "paused" && "再開"}
			</button>

			<button
				style={formControlStyle}
				onClick={() => {
					isStoppedRef.current = true;
					isPausedRef.current = false;

					if(resumeResolveRef.current){
						resumeResolveRef.current();
						resumeResolveRef.current = null;
					}

					isSortingRef.current = false;
					setSortStatus("idle");
				}}
			>
				リセット
			</button>

			<button
				style={formControlStyle}
				onClick={
					() => {
						if(!contextRef.current || !imageRef.current) return;
						isStoppedRef.current = true;
						isPausedRef.current = false;

						if(resumeResolveRef.current){
							resumeResolveRef.current();
							resumeResolveRef.current = null;
						}

						isSortingRef.current = false;
						setSortStatus("idle");
						shuffleImage(
							slicesRef.current,
							contextRef.current,
							imageRef.current,
							sliceSizeRef.current,
							audioContextRef.current,
							audioBufferRef.current,
							audioLengthRef.current,
							audioGain,
							false
						);



					}
				}
			>
				シャッフル
			</button>
		</div>

		<div style={rangePanelStyle}>
			<label style={rangeLabelStyle}>
				<span style={rangeValueStyle}>音量: {Math.round(audioGain * 100)}%</span>
				<input
					style={rangeInputStyle}
					type="range"
					min="0"
					max="100"
					step="5"
					value={Math.round(audioGain * 100)}
					onChange={(event) => {
						setAudioGain(Number(event.target.value) / 100);
					}}
				/>
			</label>

			<label style={rangeLabelStyle}>
				<span style={rangeValueStyle}>スライス数: {sliceCount}</span>
				<input
					style={rangeInputStyle}
					type="range"
					min="20"
					max="300"
					step="5"
					value={sliceCount}
					onChange={(event) => {
						if(isSortingRef.current) return;

						const value = Number(event.target.value);
						setSliceCount(value);
						rebuildSlicesAndShuffle(value);
					}}
				/>
			</label>

			<label style={rangeLabelStyle}>
				<span style={rangeValueStyle}>Delay: {sleepTime}ms</span>
				<input
					style={rangeInputStyle}
					type="range"
					min="0"
					max="100"
					step="1"
					value={sleepTime}
					onChange={(event) => {
						setSleepTime(Number(event.target.value));
					}}
				/>
			</label>
		</div>

		

		<div>
			<p>画像ファイル</p>
			<input
				style={formControlStyle}
				type="file"
				accept="image/*"
				onChange={handleImageChange}
			/>
		</div>

		<div>
			<p>音声ファイル</p>
			<input
				style={formControlStyle}
				type="file"
				accept="audio/*"
				onChange={handleAudioChange}
			/>
		</div>
    </div>
  );
}

export default App
