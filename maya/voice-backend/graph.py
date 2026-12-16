from typing import Dict, TypedDict, List
from langgraph.graph import StateGraph, END
from langchain_openai import ChatOpenAI
from langchain_core.messages import SystemMessage, HumanMessage, AIMessage

# Define the state for the graph
class CompanionState(TypedDict):
    messages: List[dict]
    insights: List[str]
    kb_context: str
    persona_prompt: str
    memories: List[str]
    final_response: str

def memory_agent(state: CompanionState) -> Dict:
    """Agent responsible for pulling relevant memories and insights."""
    # In a full implementation, this might call Mem0 or RxDB.
    # For now, it just formats the existing insights.
    memories = state.get("insights", [])
    return {"memories": memories}

def response_agent(state: CompanionState) -> Dict:
    """Agent responsible for generating the final persona-driven response."""
    # We use a dummy model here, in practice this connects to the vLLM server
    # or a local model via OpenAI compatible endpoint.
    try:
        llm = ChatOpenAI(
            model="meta-llama/Meta-Llama-3-8B-Instruct",
            api_key="dummy", 
            base_url="http://localhost:8000/v1"
        )
        
        sys_msg = state.get("persona_prompt", "You are a helpful AI companion.")
        if state.get("memories"):
            sys_msg += "\n\nRelevant User Memories:\n" + "\n".join(state["memories"])
            
        langchain_messages = [SystemMessage(content=sys_msg)]
        
        for msg in state["messages"]:
            if msg["role"] == "user":
                langchain_messages.append(HumanMessage(content=msg["content"]))
            elif msg["role"] == "assistant":
                langchain_messages.append(AIMessage(content=msg["content"]))
                
        response = llm.invoke(langchain_messages)
        return {"final_response": response.content}
    except Exception as e:
        print(f"Error in response_agent: {e}")
        return {"final_response": "I'm having a little trouble connecting my brain right now, but I'm here for you."}

def build_graph():
    workflow = StateGraph(CompanionState)
    
    workflow.add_node("memory_agent", memory_agent)
    workflow.add_node("response_agent", response_agent)
    
    workflow.set_entry_point("memory_agent")
    workflow.add_edge("memory_agent", "response_agent")
    workflow.add_edge("response_agent", END)
    
    return workflow.compile()
