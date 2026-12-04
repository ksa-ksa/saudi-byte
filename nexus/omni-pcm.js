class LinaInput extends AudioWorkletProcessor {
  constructor(){
    super();
    this.block=new Float32Array(1024);
    this.length=0;
  }
  process(inputs){
    const samples=inputs[0][0];
    if(!samples)return true;
    for(const sample of samples){
      this.block[this.length++]=sample;
      if(this.length===this.block.length){
        this.port.postMessage(this.block,[this.block.buffer]);
        this.block=new Float32Array(1024);
        this.length=0;
      }
    }
    return true;
  }
}
registerProcessor('nexus-lina-input',LinaInput);
