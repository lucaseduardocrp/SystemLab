import { goType, signatureOf, type FunctionSpec, type ServerLanguage, type TypedSignature } from '../../../shared/code/languages';

/** Printed by every harness: one marker before each case (so the user's output can be split per case) and one line with all results. */
export const CASE_MARKER = '@@SL-CASE-START@@';
export const RESULTS_MARKER = '@@SL-RESULTS@@';
export const FATAL_MARKER = '@@SL-FATAL@@';

const snake = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();
const pascal = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);

export interface SourceFile { name: string; content: string }

function pythonHarness(spec: FunctionSpec): string {
  return `import asyncio, importlib.util, inspect, json, sys, time, traceback

def fatal(message):
    sys.stdout.write("\\n${FATAL_MARKER}" + message + "\\n")
    sys.stdout.flush()
    sys.exit(0)

try:
    loaded = importlib.util.spec_from_file_location("solution", "solution.py")
    module = importlib.util.module_from_spec(loaded)
    loaded.loader.exec_module(module)
except BaseException:
    fatal(traceback.format_exc(limit=0).strip())

function = getattr(module, ${JSON.stringify(spec.functionName)}, None) or getattr(module, ${JSON.stringify(snake(spec.functionName))}, None)
if not callable(function):
    fatal("Define a function named ${snake(spec.functionName)}.")

def plain(value):
    if isinstance(value, (set, frozenset)):
        return sorted(value)
    if isinstance(value, tuple):
        return list(value)
    return str(value)

cases = json.load(open(sys.argv[1], encoding="utf-8"))
results = []
for index, case in enumerate(cases):
    sys.stdout.write("\\n${CASE_MARKER} %d\\n" % index)
    sys.stdout.flush()
    started = time.perf_counter()
    try:
        value = function(*case["args"])
        if inspect.isawaitable(value):
            value = asyncio.run(value) if inspect.iscoroutine(value) else value
        results.append({"ok": True, "value": json.loads(json.dumps(value, default=plain)), "ms": round((time.perf_counter() - started) * 1000)})
    except BaseException as error:
        results.append({"ok": False, "error": "".join(traceback.format_exception_only(type(error), error)).strip()})
sys.stdout.write("\\n${RESULTS_MARKER}" + json.dumps(results, ensure_ascii=False) + "\\n")
sys.stdout.flush()
`;
}

function goHarness(spec: FunctionSpec, signature: TypedSignature): string {
  const declarations = signature.params.map((param, index) => `\tvar a${index} ${goType(param.shape)}\n\tif err := json.Unmarshal(args[${index}], &a${index}); err != nil {\n\t\treturn map[string]any{"ok": false, "error": fmt.Sprintf("argument ${index + 1} (${param.name}): %v", err)}\n\t}`).join('\n');
  const call = `${spec.functionName}(${signature.params.map((_, index) => `a${index}`).join(', ')})`;
  const emptyAs = signature.returns.kind === 'array' ? '[]' : signature.returns.kind === 'map' ? '{}' : null;
  const fix = emptyAs ? `\tif string(encoded) == "null" {\n\t\tencoded = []byte("${emptyAs}")\n\t}\n` : '';
  return `package main

import (
\t"encoding/json"
\t"fmt"
\t"os"
\t"time"
)

func main() {
\traw, err := os.ReadFile(os.Args[1])
\tif err != nil {
\t\tfmt.Printf("\\n${FATAL_MARKER}%v\\n", err)
\t\treturn
\t}
\tvar cases []struct {
\t\tArgs []json.RawMessage \`json:"args"\`
\t}
\tjson.Unmarshal(raw, &cases)
\tresults := make([]map[string]any, 0, len(cases))
\tfor index, item := range cases {
\t\tfmt.Printf("\\n${CASE_MARKER} %d\\n", index)
\t\tresults = append(results, systemlabRun(item.Args))
\t}
\tencoded, _ := json.Marshal(results)
\tfmt.Printf("\\n${RESULTS_MARKER}%s\\n", encoded)
}

func systemlabRun(args []json.RawMessage) (result map[string]any) {
\tstarted := time.Now()
\tdefer func() {
\t\tif recovered := recover(); recovered != nil {
\t\t\tresult = map[string]any{"ok": false, "error": fmt.Sprint("panic: ", recovered)}
\t\t}
\t}()
${declarations}
\tvalue := ${call}
\tencoded, err := json.Marshal(value)
\tif err != nil {
\t\treturn map[string]any{"ok": false, "error": err.Error()}
\t}
${fix}\treturn map[string]any{"ok": true, "value": json.RawMessage(encoded), "ms": time.Since(started).Milliseconds()}
}
`;
}

function csharpHarness(spec: FunctionSpec): string {
  return `using System.Diagnostics;
using System.Reflection;
using System.Text.Json;
using System.Text.Json.Nodes;

var cases = JsonNode.Parse(File.ReadAllText(args[0]))!.AsArray();
var method = typeof(Solution).GetMethods(BindingFlags.Public | BindingFlags.Instance | BindingFlags.Static)
    .FirstOrDefault(item => string.Equals(item.Name, "${pascal(spec.functionName)}", StringComparison.OrdinalIgnoreCase));
if (method == null)
{
    Console.WriteLine("\\n${FATAL_MARKER}Define a public method named ${pascal(spec.functionName)} in class Solution.");
    return;
}
var instance = method.IsStatic ? null : Activator.CreateInstance(typeof(Solution));
var options = new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase, PropertyNameCaseInsensitive = true };
var results = new JsonArray();
for (var index = 0; index < cases.Count; index++)
{
    Console.WriteLine($"\\n${CASE_MARKER} {index}");
    var timer = Stopwatch.StartNew();
    try
    {
        var parameters = method.GetParameters();
        var values = new object?[parameters.Length];
        for (var position = 0; position < parameters.Length; position++)
            values[position] = JsonSerializer.Deserialize(cases[index]!["args"]![position]!.ToJsonString(), parameters[position].ParameterType, options);
        var value = method.Invoke(instance, values);
        if (value is Task task)
        {
            task.GetAwaiter().GetResult();
            value = task.GetType().IsGenericType ? task.GetType().GetProperty("Result")!.GetValue(task) : null;
        }
        results.Add(new JsonObject { ["ok"] = true, ["value"] = JsonNode.Parse(JsonSerializer.Serialize(value, options)), ["ms"] = timer.ElapsedMilliseconds });
    }
    catch (Exception failure)
    {
        var inner = failure is TargetInvocationException { InnerException: not null } wrapped ? wrapped.InnerException! : failure;
        results.Add(new JsonObject { ["ok"] = false, ["error"] = inner.GetType().Name + ": " + inner.Message });
    }
}
Console.WriteLine("\\n${RESULTS_MARKER}" + results.ToJsonString());
`;
}

export function projectFiles(language: ServerLanguage, spec: FunctionSpec, code: string, dotnetMajor: number): SourceFile[] {
  if (language === 'python') return [{ name: 'solution.py', content: code }, { name: 'harness.py', content: pythonHarness(spec) }];
  if (language === 'go') return [{ name: 'solution.go', content: code }, { name: 'harness.go', content: goHarness(spec, signatureOf(spec)) }];
  return [
    { name: 'Solution.cs', content: code },
    { name: 'Program.cs', content: csharpHarness(spec) },
    {
      name: 'run.csproj',
      content: `<Project Sdk="Microsoft.NET.Sdk">\n  <PropertyGroup>\n    <OutputType>Exe</OutputType>\n    <TargetFramework>net${dotnetMajor}.0</TargetFramework>\n    <ImplicitUsings>enable</ImplicitUsings>\n    <Nullable>enable</Nullable>\n    <TreatWarningsAsErrors>false</TreatWarningsAsErrors>\n    <NoWarn>CS8600;CS8601;CS8602;CS8603;CS8604;CS8618;CS8625;CS1998;CS0168;CS0219</NoWarn>\n    <InvariantGlobalization>true</InvariantGlobalization>\n    <SatelliteResourceLanguages>en</SatelliteResourceLanguages>\n  </PropertyGroup>\n</Project>\n`,
    },
  ];
}
