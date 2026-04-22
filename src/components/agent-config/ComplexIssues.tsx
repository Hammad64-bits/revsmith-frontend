import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Plus, X, Brain } from 'lucide-react';

interface ComplexIssuesProps {
    data: string[];
    onChange: (data: string[]) => void;
  }

const ComplexIssues = ({ data, onChange }: ComplexIssuesProps) => {
    const [newGuideline, setNewGuideline] = useState('');
  
    const addGuideline = () => {
      if (newGuideline.trim()) {
        onChange([...data, newGuideline.trim()]);
        setNewGuideline('');
      }
    };
  
    const removeGuideline = (index: number) => {
      onChange(data.filter((_, i) => i !== index));
    };
  
    const handleKeyPress = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addGuideline();
      }
    };
  
    return (
      <Card className="shadow-none bg-white border-none">
        {/* <CardHeader className="bg-gray-900 text-white rounded-t-lg"> */}
        <CardHeader >
          <CardTitle className="text-lg flex items-center gap-2">
            <Brain  className="w-5 h-5 text-gray-600" />
            Complex Issues
          </CardTitle>
        <CardDescription>Define specific complex issues that your AI agent should handle</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          
          
          <div className="flex gap-2">
            <Input
              placeholder="e.g., Keep responses under 30 words when possible..."
              value={newGuideline}
              onChange={(e) => setNewGuideline(e.target.value)}
              onKeyPress={handleKeyPress}
            />
            <Button onClick={addGuideline} size="icon" variant="outline">
              <Plus className="w-4 h-4" />
            </Button>
          </div>
  
          {data.length > 0 && (
            <div className="space-y-2">
              {data.map((guideline, index) => (
                <div key={index} className="flex items-start gap-2 p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <span className="text-sm font-medium text-gray-500 mt-0.5">
                    {index + 1}.
                  </span>
                  <span className="flex-1 text-sm">{guideline}</span>
                  <X 
                    className="w-4 h-4 cursor-pointer hover:text-red-500 mt-0.5" 
                    onClick={() => removeGuideline(index)}
                  />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    );
  };
export default ComplexIssues