import asyncio
import os
from langchain_openai import ChatOpenAI
from browser_use import Agent

async def execute_browser_task(task_instruction: str, headless: bool = True):
    """
    Executes a web browsing task autonomously using an LLM.
    """
    # Initialize the LLM (requires OPENAI_API_KEY)
    # This will control the browser
    llm = ChatOpenAI(model="gpt-4o")
    
    print(f"Starting browser agent for task: '{task_instruction}'")
    
    agent = Agent(
        task=task_instruction,
        llm=llm,
    )
    
    # We could theoretically configure headless=headless on the Playwright browser 
    # but browser-use handles the default playwright instance creation.
    
    result = await agent.run()
    print("Agent execution complete.")
    return result

if __name__ == "__main__":
    # Test execution
    if os.getenv("OPENAI_API_KEY"):
        task = "Go to Reddit.com, search for 'Local LLMs', and summarize the top post."
        result = asyncio.run(execute_browser_task(task))
        print("RESULT:")
        print(result)
    else:
        print("OPENAI_API_KEY not set. Cannot run action agent test.")
