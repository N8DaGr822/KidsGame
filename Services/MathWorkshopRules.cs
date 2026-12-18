namespace KidsGameLauncher.Services;

public static class MathWorkshopRules
{
    public enum Mode { Addition, Subtraction, Multiplication, Division }
    public enum Level { HandsOn, BiggerBuilds, NumberChallenge }
    public readonly record struct Answer(int Count,int Left=0);

    public sealed record Problem(Mode Mode,int A,int B)
    {
        public int Pieces => Mode==Mode.Addition ? A+B : A;
        public Answer Solution => Mode switch
        {
            Mode.Addition=>new(A+B), Mode.Subtraction=>new(A-B),
            Mode.Multiplication=>new(A*B), _=>new(A/B,A%B)
        };
        public string Equation => Mode switch
        {
            Mode.Addition=>$"{A} + {B}", Mode.Subtraction=>$"{A} − {B}",
            Mode.Multiplication=>$"{A} × {B}", _=>$"{A} ÷ {B}"
        };
    }

    public static Problem First(Mode mode,Level level) => level switch
    {
        Level.HandsOn=>mode switch
        {
            Mode.Addition=>new(mode,3,4),Mode.Subtraction=>new(mode,9,4),
            Mode.Multiplication=>new(mode,3,4),_=>new(mode,12,3)
        },
        Level.BiggerBuilds=>mode switch
        {
            Mode.Addition=>new(mode,7,8),Mode.Subtraction=>new(mode,15,7),
            Mode.Multiplication=>new(mode,4,5),_=>new(mode,13,3)
        },
        _=>mode switch
        {
            Mode.Addition=>new(mode,26,18),Mode.Subtraction=>new(mode,52,19),
            Mode.Multiplication=>new(mode,7,8),_=>new(mode,29,6)
        }
    };

    public static Problem Next(Mode mode,Level level,Random random,Problem previous)
    {
        int tier=(int)level;
        Problem candidate;
        do
        {
            int groups=random.Next(2,mode==Mode.Division&&tier==1?5:4+tier*3);
            int each=random.Next(2,mode==Mode.Division&&tier==1?6:5+tier*3);
            candidate=mode switch
            {
                Mode.Addition=>new(mode,random.Next(1,6+tier*12),random.Next(1,6+tier*12)),
                Mode.Subtraction=>Difference(mode,random.Next(3,11+tier*22),random),
                Mode.Multiplication=>new(mode,groups,each),
                _=>new(mode,groups*each+(tier==0?0:random.Next(groups)),groups)
            };
        } while(candidate==previous);
        return candidate;
    }
    private static Problem Difference(Mode mode,int start,Random random)=>new(mode,start,random.Next(1,start+1));

    public static Answer[] Choices(Problem problem,Random random)
    {
        var right=problem.Solution;
        var result=new HashSet<Answer>{right};
        if(problem.Mode==Mode.Division && problem.B>1)
            result.Add(right with {Left=(right.Left+1)%problem.B});
        for(int offset=1;result.Count<4;offset++)
        {
            if(right.Count>=offset)result.Add(right with {Count=right.Count-offset});
            if(result.Count<4)result.Add(right with {Count=right.Count+offset});
        }
        return result.OrderBy(a=>a.Count).ThenBy(a=>a.Left).OrderBy(_=>random.Next()).ToArray();
    }

    public sealed class Work(Problem problem,bool handsOn)
    {
        private readonly HashSet<int> moved=[];
        private readonly int[] baskets=new int[problem.Mode==Mode.Division?problem.B:0];
        public Problem Request {get;}=problem;
        public bool HandsOn {get;}=handsOn;
        public int Moved=>moved.Count;
        public int Distributed=>baskets.Sum();
        public int Remaining=>Request.A-Distributed-Extras;
        public int Extras{get;private set;}
        public bool Solved{get;private set;}
        public IReadOnlyList<int> Baskets=>baskets;
        public bool EqualBaskets=>baskets.Length>0 && baskets.All(x=>x==Request.Solution.Count);
        public bool Ready=>!HandsOn || (Request.Mode switch
        {
            Mode.Addition=>Moved==Request.A+Request.B,
            Mode.Subtraction=>Moved==Request.B,
            Mode.Multiplication=>Moved==Request.A,
            _=>EqualBaskets&&Remaining==0
        });
        public bool WasMoved(int item)=>moved.Contains(item);
        public bool Move(int item)
        {
            if(Solved||!HandsOn||Request.Mode==Mode.Division||item<0||item>=Request.Pieces)return false;
            return (Request.Mode!=Mode.Subtraction||Moved<Request.B)&&moved.Add(item);
        }
        public bool Share(int basket)
        {
            if(Solved||!HandsOn||basket<0||basket>=baskets.Length||Remaining<=0||baskets[basket]>=Request.Solution.Count)return false;
            baskets[basket]++;
            return true;
        }
        public bool SetAside()
        {
            if(Solved||!HandsOn||!EqualBaskets||Remaining<=0)return false;
            Extras++;
            return true;
        }
        public bool Submit(Answer answer)
        {
            if(Solved||!Ready||answer!=Request.Solution)return false;
            return Solved=true;
        }
        public void Reset()
        {
            if(Solved)return;
            moved.Clear();
            Array.Clear(baskets);
            Extras=0;
        }
    }
}
