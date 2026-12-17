' Starts ASKmessy without a console window. Errors go to %TEMP%\askmessy-error.log
Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")
sh.CurrentDirectory = fso.GetParentFolderName(WScript.ScriptFullName)
node = "node"
If sh.Run("cmd /c node -v", 0, True) <> 0 Then
  If fso.FileExists("C:\Program Files\nodejs\node.exe") Then
    node = """C:\Program Files\nodejs\node.exe"""
  Else
    MsgBox "Node.js was not found. Install it from nodejs.org, then double-click ASKmessy.bat.", 48, "ASKmessy"
    WScript.Quit 1
  End If
End If
sh.Run "cmd /c " & node & " server.js --app 2>>""%TEMP%\askmessy-error.log""", 0, False
